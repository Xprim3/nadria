import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isUuid } from "@/lib/validate-uuid";

describe("isUuid", () => {
  it("accepts valid uuids", () => {
    assert.equal(isUuid("550e8400-e29b-41d4-a716-446655440000"), true);
  });

  it("rejects invalid values", () => {
    assert.equal(isUuid("not-a-uuid"), false);
    assert.equal(isUuid("123"), false);
  });
});