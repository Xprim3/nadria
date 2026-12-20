/**
 * Resolve the client IP for rate limiting and auditing.
 * Prefer Vercel's trusted header; avoid the spoofable leftmost X-Forwarded-For hop.
 */
export function getClientIp(
  headerSource: Headers | { get(name: string): string | null },
): string {
  const vercelIp = headerSource.get("x-vercel-forwarded-for")?.trim();
  if (vercelIp) {
    const first = vercelIp.split(",")[0]?.trim();
    if (first) return first;
  }

  const realIp = headerSource.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  const forwarded = headerSource.get("x-forwarded-for");
  if (forwarded) {
    const hops = forwarded
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    if (hops.length > 0) {
      for (let i = hops.length - 1; i >= 0; i -= 1) {
        const hop = hops[i];
        if (hop && !isPrivateOrLocalIp(hop)) return hop;
      }
      return hops[0] ?? "unknown";
    }
  }

  return "unknown";
}

function isPrivateOrLocalIp(ip: string): boolean {
  if (ip === "::1" || ip === "127.0.0.1") return true;
  if (ip.startsWith("10.")) return true;
  if (ip.startsWith("192.168.")) return true;
  const match172 = /^172\.(\d+)\./.exec(ip);
  if (match172) {
    const second = Number(match172[1]);
    if (second >= 16 && second <= 31) return true;
  }
  if (ip.startsWith("fc") || ip.startsWith("fd") || ip.startsWith("fe80:")) {
    return true;
  }
  return false;
}