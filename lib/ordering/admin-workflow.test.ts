import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  adminOrderPrimaryAdvanceTarget,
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

describe("admin one-step finish workflow", () => {
  it("uses complete target from preparing for delivery and pickup labels", () => {
    assert.equal(adminOrderPrimaryAdvanceTarget("preparing"), "complete");
    assert.equal(
      adminOrderPrimaryTileActionLabel("preparing", "delivery"),
      "Delivery",
    );
    assert.equal(
      adminOrderPrimaryTileActionLabel("preparing", "pickup"),
      "Ready",
    );
  });
});

describe("adminOrderPrimaryAdvanceTarget", () => {
  it("finishes directly from preparing", () => {
    assert.equal(adminOrderPrimaryAdvanceTarget("preparing"), "complete");
    assert.equal(adminOrderPrimaryAdvanceTarget("confirmed"), "complete");
  });

  it("still supports legacy ready and out_for_delivery", () => {
    assert.equal(adminOrderPrimaryAdvanceTarget("ready"), "complete");
    assert.equal(adminOrderPrimaryAdvanceTarget("out_for_delivery"), "complete");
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