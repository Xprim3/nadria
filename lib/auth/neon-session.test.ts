import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isNeonAuthCookieWriteError } from "@/lib/auth/neon-session";

describe("isNeonAuthCookieWriteError", () => {
  it("detects Next.js cookie modification errors", () => {
    const error = new Error(
      "Cookies can only be modified in a Server Action or Route Handler",
    );
    assert.equal(isNeonAuthCookieWriteError(error), true);
  });

  it("returns false for unrelated errors", () => {
    assert.equal(isNeonAuthCookieWriteError(new Error("network")), false);
    assert.equal(isNeonAuthCookieWriteError("oops"), false);
  });
});