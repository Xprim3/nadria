// Unit tests must never consume a real restaurant quota.
delete process.env.DATABASE_URL;
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  checkOrderPostRateLimit,
  checkPayPalCaptureRateLimit,
  resetRateLimitsForTests,
} from "@/lib/ordering/rate-limit";

describe("checkOrderPostRateLimit", () => {
  it("limits by ip", async () => {
    resetRateLimitsForTests();
    const ip = "203.0.113.9";
    for (let i = 0; i < 8; i += 1) {
      const ok = await checkOrderPostRateLimit(ip);
      assert.equal(ok.ok, true);
    }
    const blocked = await checkOrderPostRateLimit(ip);
    assert.equal(blocked.ok, false);
  });
});

describe("checkPayPalCaptureRateLimit", () => {
  it("limits capture attempts per ip", async () => {
    resetRateLimitsForTests();
    const ip = "198.51.100.44";
    for (let i = 0; i < 20; i += 1) {
      assert.equal((await checkPayPalCaptureRateLimit(ip)).ok, true);
    }
    assert.equal((await checkPayPalCaptureRateLimit(ip)).ok, false);
  });
});