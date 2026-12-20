import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  adminOrderPrimaryActionLabel,
  adminOrderPrimaryAdvanceTarget,
  adminOrderShowAcceptAction,
} from "@/lib/ordering/admin-workflow";

describe("admin workflow helpers", () => {
  it("accept is only for pending orders", () => {
    assert.equal(adminOrderShowAcceptAction("pending"), true);
    assert.equal(adminOrderShowAcceptAction("preparing"), false);
  });

  it("advance from preparing uses ready target (fulfillment-specific status)", () => {
    assert.equal(adminOrderPrimaryAdvanceTarget("preparing"), "ready");
    assert.equal(adminOrderPrimaryActionLabel("preparing", "delivery"), "Out for delivery");
    assert.equal(adminOrderPrimaryActionLabel("preparing", "pickup"), "Ready for pickup");
  });

  it("legacy confirmed orders can skip to fulfillment step", () => {
    assert.equal(adminOrderPrimaryAdvanceTarget("confirmed"), "ready");
    assert.equal(adminOrderPrimaryActionLabel("confirmed", "pickup"), "Ready for pickup");
  });

  it("finish from ready or out_for_delivery", () => {
    assert.equal(adminOrderPrimaryAdvanceTarget("ready"), "complete");
    assert.equal(adminOrderPrimaryActionLabel("out_for_delivery", "delivery"), "Finish");
  });
});