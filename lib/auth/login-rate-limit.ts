import { checkRateLimit } from "@/lib/ordering/rate-limit";

export function checkLoginRateLimit(ip: string) {
  return checkRateLimit(`login:ip:${ip}`);
}