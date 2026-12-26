import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parsePlaceOrderBody } from "@/lib/ordering/parse-place-order-body";
import { OrderValidationError } from "@/lib/ordering/pricing";

describe("parsePlaceOrderBody", () => {
  it("rejects non-object payloads", () => {
    assert.throws(
      () => parsePlaceOrderBody(null),
      (e: unknown) => e instanceof OrderValidationError && e.code === "payload",
    );
  });

  it("rejects online payment unless explicitly allowed", () => {
    assert.throws(
      () =>
        parsePlaceOrderBody({
          fulfillmentType: "pickup",
          paymentMethod: "online_pickup",
          requestedTimeType: "asap",
          customerName: "Alex",
          customerPhone: "0651 123",
          lines: [{ menuItemId: "550e8400-e29b-41d4-a716-446655440000", quantity: 1, modifiers: [] }],
        }),
      (e: unknown) => e instanceof OrderValidationError && e.code === "payload",
    );
  });

  it("parses online payment when allowed", () => {
    const parsed = parsePlaceOrderBody(
      {
        fulfillmentType: "pickup",
        paymentMethod: "online_pickup",
        requestedTimeType: "asap",
        customerName: "Alex",
        customerPhone: "0651 123",
        lines: [{ menuItemId: "550e8400-e29b-41d4-a716-446655440000", quantity: 1, modifiers: [] }],
      },
      { allowOnlinePayment: true },
    );
    assert.equal(parsed.paymentMethod, "online_pickup");
  });

  it("parses a minimal valid pickup order", () => {
    const parsed = parsePlaceOrderBody({
      fulfillmentType: "pickup",
      paymentMethod: "cash_pickup",
      requestedTimeType: "asap",
      customerName: "Alex",
      customerPhone: "0651 123",
      lines: [{ menuItemId: "550e8400-e29b-41d4-a716-446655440000", quantity: 2, modifiers: [] }],
    });
    assert.equal(parsed.lines[0]?.quantity, 2);
  });
});