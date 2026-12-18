import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { requireAdminSession } from "@/lib/auth/admin-api";

describe("requireAdminSession", () => {
  it("returns 401-style response when auth is not configured in test env", async () => {
    const result = await requireAdminSession();
    const status =
      "error" in result && result.error ? result.error.status : 200;
    assert.equal(status, 503);
  });
});