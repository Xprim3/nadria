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
    window_start: string;
    locked_until: string | null;
  }>(
    await sql`
      select attempts, window_start, locked_until
      from auth_rate_limit
      where key = ${key}
      limit 1
    `,
  );

  if (row?.locked_until && new Date(row.locked_until) > now) {
    const retryAfterSec = Math.ceil(
      (new Date(row.locked_until).getTime() - now.getTime()) / 1000,
    );
    return { ok: false, retryAfterSec: Math.max(retryAfterSec, 1) };
  }

  const windowStart = row?.window_start ? new Date(row.window_start) : null;
  const windowExpired =
    !windowStart || now.getTime() - windowStart.getTime() >= WINDOW_MS;

  if (!row || windowExpired || (row.locked_until && new Date(row.locked_until) <= now)) {
    await sql`
      insert into auth_rate_limit (key, attempts, window_start, locked_until)
      values (${key}, 1, ${now}, null)
      on conflict (key) do update
      set
        attempts = 1,
        window_start = ${now},
        locked_until = null
    `;
    return { ok: true };
  }

  const nextAttempts = row.attempts + 1;
  if (nextAttempts > MAX_ATTEMPTS) {
    const lockedUntil = new Date(now.getTime() + WINDOW_MS);
    await sql`
      update auth_rate_limit
      set locked_until = ${lockedUntil}
      where key = ${key}
    `;
    return {
      ok: false,
      retryAfterSec: Math.ceil(WINDOW_MS / 1000),
    };
  }

  await sql`
    update auth_rate_limit
    set attempts = ${nextAttempts}
    where key = ${key}
  `;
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