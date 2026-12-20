import type { Sql } from "@/lib/db";
import { firstRow, getSql } from "@/lib/db";
import { checkRateLimit } from "@/lib/ordering/rate-limit";

export type RateLimitResult =
  | { ok: true }
  | { ok: false; retryAfterSec: number };

const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 8;

let durableTableMissingWarned = false;

function isMissingAuthRateLimitTableError(err: unknown): boolean {
  if (err && typeof err === "object" && "code" in err) {
    const code = String((err as { code: string }).code);
    if (code === "42P01") return true;
  }
  const message = err instanceof Error ? err.message : String(err);
  return message.includes("auth_rate_limit") && message.includes("does not exist");
}

async function checkDurableLoginRateLimit(
  sql: Sql,
  key: string,
): Promise<RateLimitResult> {
  const now = new Date();
  const row = firstRow<{
    attempts: number;
    locked_until: string | null;
  }>(
    await sql`
      insert into auth_rate_limit as r (key, attempts, window_start, locked_until)
      values (${key}, 1, ${now}::timestamptz, null)
      on conflict (key) do update set
        attempts = case
          when r.locked_until is not null and r.locked_until > ${now}::timestamptz
            then r.attempts
          when r.window_start is null
            or ${now}::timestamptz - r.window_start >= (${WINDOW_MS}::bigint * interval '1 millisecond')
            or (r.locked_until is not null and r.locked_until <= ${now}::timestamptz)
          then 1
          when r.attempts >= ${MAX_ATTEMPTS}
            then r.attempts
          else r.attempts + 1
        end,
        window_start = case
          when r.locked_until is not null and r.locked_until > ${now}::timestamptz
            then r.window_start
          when r.window_start is null
            or ${now}::timestamptz - r.window_start >= (${WINDOW_MS}::bigint * interval '1 millisecond')
            or (r.locked_until is not null and r.locked_until <= ${now}::timestamptz)
          then ${now}::timestamptz
          else r.window_start
        end,
        locked_until = case
          when r.locked_until is not null and r.locked_until > ${now}::timestamptz
            then r.locked_until
          when r.window_start is not null
            and ${now}::timestamptz - r.window_start < (${WINDOW_MS}::bigint * interval '1 millisecond')
            and (r.locked_until is null or r.locked_until <= ${now}::timestamptz)
            and r.attempts >= ${MAX_ATTEMPTS}
          then ${now}::timestamptz + (${WINDOW_MS}::bigint * interval '1 millisecond')
          else null
        end
      returning attempts, locked_until
    `,
  );

  if (row?.locked_until && new Date(row.locked_until) > now) {
    const retryAfterSec = Math.ceil(
      (new Date(row.locked_until).getTime() - now.getTime()) / 1000,
    );
    return { ok: false, retryAfterSec: Math.max(retryAfterSec, 1) };
  }

  return { ok: true };
}

export async function checkLoginRateLimit(key: string): Promise<RateLimitResult> {
  const sql = getSql();
  if (sql) {
    try {
      return await checkDurableLoginRateLimit(sql, key);
    } catch (err) {
      if (isMissingAuthRateLimitTableError(err)) {
        if (!durableTableMissingWarned) {
          durableTableMissingWarned = true;
          console.warn(
            "auth_rate_limit table missing; using in-memory login rate limit fallback.",
          );
        }
      } else {
        console.warn("Durable login rate limit failed; using in-memory fallback.", err);
      }
    }
  }
  return checkRateLimit(key);
}