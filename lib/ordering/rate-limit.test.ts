import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  checkOrderPostRateLimit,
  checkPayPalCaptureRateLimit,
  resetRateLimitsForTests,
} from "@/lib/ordering/rate-limit";

describe("checkOrderPostRateLimit", () => {
  it("limits by ip even when phone changes", () => {
    resetRateLimitsForTests();
    const ip = "203.0.113.9";
    for (let i = 0; i < 8; i += 1) {
      const ok = checkOrderPostRateLimit(ip, `phone${i}`);
      assert.equal(ok.ok, true);
    }
    const blocked = checkOrderPostRateLimit(ip, "another-phone");
    assert.equal(blocked.ok, false);
  });
});

describe("checkPayPalCaptureRateLimit", () => {
  it("limits capture attempts per ip", () => {
    resetRateLimitsForTests();
    const ip = "198.51.100.44";
    for (let i = 0; i < 20; i += 1) {
      assert.equal(checkPayPalCaptureRateLimit(ip).ok, true);
    }
    assert.equal(checkPayPalCaptureRateLimit(ip).ok, false);
  });
});