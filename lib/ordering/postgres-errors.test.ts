import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isPostgresUniqueViolation } from "@/lib/ordering/postgres-errors";

describe("isPostgresUniqueViolation", () => {
  it("detects code 23505", () => {
    assert.equal(isPostgresUniqueViolation({ code: "23505" }), true);
    assert.equal(isPostgresUniqueViolation({ code: "23503" }), false);
  });
});