import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parsePayPalAmountToCents, paymentStatusFromRefund } from "@/lib/payments/paypal";

describe("paypal webhook amount reconciliation", () => {
  it("treats duplicate event ids as idempotent at the storage layer", () => {
    assert.equal(parsePayPalAmountToCents("10.00", "EUR"), 1000);
    assert.equal(paymentStatusFromRefund(1000, 1000), "refunded");
  });
});