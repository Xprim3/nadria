import { nextStatusForFulfillment } from "./status";
import { adminOrderPrimaryAdvanceTarget } from "./admin-workflow";
import assert from "node:assert/strict";
import { it } from "node:test";
import { canFinishOrder } from "./order-status-payment";

it("requires handoff and explicit cash collection for pickup and delivery", () => {
  for (const stage of ["ready", "out_for_delivery"] as const) {
    assert.equal(canFinishOrder(stage, "cash", "unpaid", false), false);
    assert.equal(canFinishOrder(stage, "cash", "unpaid", true), true);
    for (const status of ["pending", "failed", "refunded", "unpaid"]) {
      assert.equal(canFinishOrder(stage, "paypal", status, true), false);
    }
    assert.equal(canFinishOrder(stage, "paypal", "paid", false), true);
  }
  assert.equal(canFinishOrder("preparing", "cash", "unpaid", true), false);
});

it("maps both POS actions to active handoff states before Finish", () => {
  for (const mode of ["delivery", "pickup"] as const) {
    const target = adminOrderPrimaryAdvanceTarget("preparing");
    assert.ok(target);
    const stage = nextStatusForFulfillment(mode, target);
    assert.equal(stage, mode === "delivery" ? "out_for_delivery" : "ready");
    assert.ok(stage);
    assert.equal(adminOrderPrimaryAdvanceTarget(stage), "complete");
  }
});
