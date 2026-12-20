import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  adminOrderPrimaryTileActionLabel,
  adminOrderWorkflowTileKinds,
} from "@/lib/ordering/admin-workflow";

describe("adminOrderWorkflowTileKinds", () => {
  it("orders POS tiles as print, reject, then primary for pending", () => {
    assert.deepEqual(adminOrderWorkflowTileKinds("pending"), [
      "print",
      "reject",
      "primary",
    ]);
  });

  it("omits reject for preparing workflow", () => {
    assert.deepEqual(adminOrderWorkflowTileKinds("preparing"), [
      "print",
      "primary",
    ]);
  });
});

describe("adminOrderPrimaryTileActionLabel", () => {
  it("uses short delivery and ready labels", () => {
    assert.equal(
      adminOrderPrimaryTileActionLabel("confirmed", "delivery"),
      "Delivery",
    );
    assert.equal(
      adminOrderPrimaryTileActionLabel("preparing", "pickup"),
      "Ready",
    );
    assert.equal(
      adminOrderPrimaryTileActionLabel("out_for_delivery", "delivery"),
      "Finish",
    );
  });
});