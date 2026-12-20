import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  formatPayPalAmountEur,
  parsePayPalAmountToCents,
  paymentStatusFromRefund,
  verifyCaptureMatchesOrderTotal,
} from "@/lib/payments/paypal";

describe("paypal amount helpers", () => {
  it("formats EUR totals with two decimals", () => {
    assert.equal(formatPayPalAmountEur(1299), "12.99");
    assert.equal(formatPayPalAmountEur(500), "5.00");
  });

  it("parses and verifies capture amounts in EUR cents", () => {
    assert.equal(parsePayPalAmountToCents("12.99", "EUR"), 1299);
    assert.equal(parsePayPalAmountToCents("5", "EUR"), 500);
    assert.equal(parsePayPalAmountToCents("5.5", "USD"), null);
    assert.equal(
      verifyCaptureMatchesOrderTotal({
        currencyCode: "EUR",
        amountValue: "12.99",
        totalCents: 1299,
      }),
      true,
    );
    assert.equal(
      verifyCaptureMatchesOrderTotal({
        currencyCode: "EUR",
        amountValue: "12.98",
        totalCents: 1299,
      }),
      false,
    );
  });

  it("maps refund totals to payment status", () => {
    assert.equal(paymentStatusFromRefund(1000, 1000), "refunded");
    assert.equal(paymentStatusFromRefund(1000, 400), "partially_refunded");
    assert.equal(paymentStatusFromRefund(1000, 0), "paid");
  });
});