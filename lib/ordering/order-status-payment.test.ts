import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  resolvePaymentStatusAfterOrderAdvance,
  shouldAutoMarkOrderPaidOnStatus,
} from "@/lib/ordering/order-status-payment";

describe("shouldAutoMarkOrderPaidOnStatus", () => {
  it("marks paid on completed, ready, and out_for_delivery", () => {
    assert.equal(shouldAutoMarkOrderPaidOnStatus("completed"), true);
    assert.equal(shouldAutoMarkOrderPaidOnStatus("ready"), true);
    assert.equal(shouldAutoMarkOrderPaidOnStatus("out_for_delivery"), true);
  });

  it("does not mark paid while order is still in kitchen", () => {
    assert.equal(shouldAutoMarkOrderPaidOnStatus("preparing"), false);
    assert.equal(shouldAutoMarkOrderPaidOnStatus("pending"), false);
  });
});

describe("resolvePaymentStatusAfterOrderAdvance", () => {
  it("sets paid when finishing from preparing via completed", () => {
    assert.equal(
      resolvePaymentStatusAfterOrderAdvance("completed", "unpaid"),
      "paid",
    );
    assert.equal(
      resolvePaymentStatusAfterOrderAdvance("completed", null),
      "paid",
    );
  });

  it("preserves refunded orders", () => {
    assert.equal(
      resolvePaymentStatusAfterOrderAdvance("completed", "refunded"),
      null,
    );
    assert.equal(
      resolvePaymentStatusAfterOrderAdvance("out_for_delivery", "partially_refunded"),
      null,
    );
  });

  it("ignores non-payment statuses", () => {
    assert.equal(
      resolvePaymentStatusAfterOrderAdvance("preparing", "unpaid"),
      null,
    );
  });
});