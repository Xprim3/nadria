import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Sql } from "@/lib/db";
import { applyCompletedPayPalCapture } from "@/lib/payments/paypal-capture-apply";

const order = {
  id: "11111111-1111-4111-8111-111111111111",
  order_number: "20261220-001",
  total_cents: 1299,
  payment_status: "pending",
  paypal_order_id: "PAYPAL-ORDER-1",
};

function mockSqlRecordingUpdates(): { sql: Sql; updates: string[] } {
  const updates: string[] = [];
  const sql = (async (strings: TemplateStringsArray) => {
    const query = strings.join("?");
    updates.push(query);
    return [{ id: order.id }];
  }) as unknown as Sql;
  return { sql, updates };
}

describe("applyCompletedPayPalCapture amount mismatch audit", () => {
  it("preserves paypal_capture_id on failed status and logs structured alert", async () => {
    const logged: unknown[] = [];
    const originalError = console.error;
    console.error = (payload: unknown) => {
      logged.push(payload);
    };

    const { sql, updates } = mockSqlRecordingUpdates();

    try {
      const outcome = await applyCompletedPayPalCapture(
        sql,
        order,
        {
          captureId: "CAPTURE-99",
          currencyCode: "EUR",
          amountValue: "10.00",
          status: "COMPLETED",
        },
        "PAYPAL-ORDER-1",
      );

      assert.equal(outcome.kind, "amount_mismatch");
      assert.equal(logged.length, 1);
      assert.deepEqual(logged[0], {
        event: "paypal_capture_amount_mismatch",
        orderId: order.id,
        orderNumber: order.order_number,
        paypalOrderId: "PAYPAL-ORDER-1",
        paypalCaptureId: "CAPTURE-99",
        expectedCents: 1299,
        capturedCents: 1000,
        capturedCurrency: "EUR",
      });
      assert.ok(
        updates.some(
          (q) => q.includes("payment_status = 'failed'") && q.includes("paypal_capture_id"),
        ),
      );
    } finally {
      console.error = originalError;
    }
  });
});