import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ADMIN_ORDER_CHIME_SEQUENCE_COUNT } from "@/components/admin/admin-chime";

describe("admin chime profile", () => {
  it("plays one kitchen bell sequence per order alert", () => {
    assert.equal(ADMIN_ORDER_CHIME_SEQUENCE_COUNT, 1);
  });
});