type Bucket = {
  count: number;
  resetAt: number;
};

const buckets = new Map<string, Bucket>();

const WINDOW_MS = 15 * 60 * 1000;
const MAX_PER_WINDOW = 8;

export function checkRateLimit(key: string): { ok: true } | { ok: false; retryAfterSec: number } {
  const now = Date.now();
  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return { ok: true };
  }
  if (existing.count >= MAX_PER_WINDOW) {
    return {
      ok: false,
      retryAfterSec: Math.ceil((existing.resetAt - now) / 1000),
    };
  }
  existing.count += 1;
  return { ok: true };
}

export function resetRateLimitsForTests() {
  buckets.clear();
}

export function checkOrderPostRateLimit(ip: string, phoneDigits: string) {
  const byIp = checkRateLimit(`order:ip:${ip}`);
  if (!byIp.ok) return byIp;
  const byIpPhone = checkRateLimit(`order:ip:${ip}:phone:${phoneDigits}`);
  return byIpPhone;
}