import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { resetRateLimitsForTests } from "@/lib/ordering/rate-limit";
import { checkLoginRateLimit } from "@/lib/security/rate-limit";

describe("checkLoginRateLimit", () => {
  it("blocks after the configured attempt threshold (in-memory fallback)", async () => {
    resetRateLimitsForTests();
    const key = `login:ip:mem-${Date.now()}`;
    for (let i = 0; i < 8; i += 1) {
      assert.equal((await checkLoginRateLimit(key)).ok, true);
    }
    const blocked = await checkLoginRateLimit(key);
    assert.equal(blocked.ok, false);
    if (!blocked.ok) {
      assert.ok(blocked.retryAfterSec > 0);
    }
  });
});