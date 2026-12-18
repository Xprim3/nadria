import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  sortOrdersFromOrderedIds,
  swapInOrderedIds,
} from "@/lib/admin/menu-reorder";

describe("swapInOrderedIds", () => {
  const ids = ["a", "b", "c"];

  it("moves an item down", () => {
    assert.deepEqual(swapInOrderedIds(ids, "b", "down"), ["a", "c", "b"]);
  });

  it("moves an item up", () => {
    assert.deepEqual(swapInOrderedIds(ids, "b", "up"), ["b", "a", "c"]);
  });

  it("returns null at boundaries", () => {
    assert.equal(swapInOrderedIds(ids, "a", "up"), null);
    assert.equal(swapInOrderedIds(ids, "c", "down"), null);
  });

  it("returns null for unknown id", () => {
    assert.equal(swapInOrderedIds(ids, "z", "up"), null);
  });
});

describe("sortOrdersFromOrderedIds", () => {
  it("assigns one-based sort_order", () => {
    assert.deepEqual(sortOrdersFromOrderedIds(["x", "y"]), [
      { id: "x", sort_order: 1 },
      { id: "y", sort_order: 2 },
    ]);
  });
});