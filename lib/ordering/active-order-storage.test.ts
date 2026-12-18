import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  ACTIVE_ORDER_MAX_AGE_MS,
  isStoredActiveOrderExpired,
  shouldClearActiveOrderForStatus,
} from "@/lib/ordering/active-order-storage";

describe("active order storage helpers", () => {
  it("treats entries older than 24h as expired", () => {
    const savedAt = 1_000_000;
    const now = savedAt + ACTIVE_ORDER_MAX_AGE_MS + 1;
    assert.equal(isStoredActiveOrderExpired(savedAt, now), true);
    assert.equal(isStoredActiveOrderExpired(savedAt, savedAt + ACTIVE_ORDER_MAX_AGE_MS), false);
  });

  it("clears storage for terminal order statuses only", () => {
    assert.equal(shouldClearActiveOrderForStatus("completed"), true);
    assert.equal(shouldClearActiveOrderForStatus("cancelled"), true);
    assert.equal(shouldClearActiveOrderForStatus("preparing"), false);
    assert.equal(shouldClearActiveOrderForStatus("pending"), false);
  });
});