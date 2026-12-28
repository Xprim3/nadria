import { createHash } from "node:crypto";
import { getSql, firstRow } from "@/lib/db";

type Bucket = { attempts: number; expires: number };
const buckets = new Map<string, Bucket>();
const windowMs = 15 * 60 * 1000;

async function checkLimit(scope: string, ip: string, limit: number) {
  const key = createHash("sha256").update(scope + ":" + ip).digest("hex");
  const sql = getSql();
  if (sql) {
    try {
      const row = firstRow<{ attempts: number; retry: number }>(await sql`
        with cleanup as (
          delete from checkout_rate_limit where expires_at <= now() and key <> ${key}
        )
        insert into checkout_rate_limit as r (key, attempts, expires_at)
        values (${key}, 1, now() + interval '15 minutes')
        on conflict (key) do update set
          attempts = case when r.expires_at <= now() then 1
            else least(r.attempts + 1, ${limit + 1}) end,
          expires_at = case when r.expires_at <= now() then excluded.expires_at
            else r.expires_at end
        returning attempts, ceil(extract(epoch from expires_at - now()))::int as retry
      `);
      if (row) return row.attempts <= limit
        ? { ok: true as const }
        : { ok: false as const, retryAfterSec: row.retry };
    } catch (error) {
      // Preserve service during rollout before the additive migration is installed.
      if ((error as { code?: string }).code !== "42P01") throw error;
    }
  }

  return checkRateLimit(key, limit);
}

export function checkRateLimit(key: string, limit = 8) {
  const now = Date.now();
  for (const [id, bucket] of buckets) if (bucket.expires <= now) buckets.delete(id);
  const bucket = buckets.get(key) ?? { attempts: 0, expires: now + windowMs };
  buckets.set(key, bucket);
  if (++bucket.attempts > limit) {
    return { ok: false as const, retryAfterSec: Math.ceil((bucket.expires - now) / 1000) };
  }
  return { ok: true as const };
}

export function resetRateLimitsForTests() {
  buckets.clear();
}

export function checkOrderPostRateLimit(ip: string) {
  return checkLimit("order", ip, 8);
}

export function checkPayPalCaptureRateLimit(ip: string) {
  return checkLimit("capture", ip, 20);
}
