import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getClientIp } from "@/lib/security/client-ip";

function headers(map: Record<string, string>): Headers {
  return new Headers(map);
}

describe("getClientIp", () => {
  it("prefers x-vercel-forwarded-for over spoofable x-forwarded-for", () => {
    const ip = getClientIp(
      headers({
        "x-forwarded-for": "203.0.113.9, 10.0.0.1",
        "x-vercel-forwarded-for": "198.51.100.42",
      }),
    );
    assert.equal(ip, "198.51.100.42");
  });

  it("uses x-real-ip when Vercel header is absent", () => {
    const ip = getClientIp(
      headers({
        "x-real-ip": "203.0.113.50",
        "x-forwarded-for": "203.0.113.9",
      }),
    );
    assert.equal(ip, "203.0.113.50");
  });

  it("picks rightmost public hop from x-forwarded-for", () => {
    const ip = getClientIp(
      headers({
        "x-forwarded-for": "203.0.113.9, 10.0.0.1, 198.51.100.7",
      }),
    );
    assert.equal(ip, "198.51.100.7");
  });

  it("falls back to leftmost when all forwarded hops are private", () => {
    const ip = getClientIp(
      headers({
        "x-forwarded-for": "10.1.2.3, 192.168.1.1",
      }),
    );
    assert.equal(ip, "10.1.2.3");
  });
});