import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Sql } from "@/lib/db";
import {
  canApplyCaptureDeniedToStatus,
  captureCompletedMayUpdatePaymentStatus,
  processPayPalWebhookInTransaction,
  resolveWebhookOrderLookup,
} from "@/lib/payments/paypal-webhook-transaction";
import type { PayPalWebhookEvent } from "@/lib/payments/paypal";

const sampleEvent: PayPalWebhookEvent = {
  id: "evt-test-1",
  event_type: "PAYMENT.CAPTURE.COMPLETED",
  resource: {
    id: "CAPTURE-1",
    custom_id: "11111111-1111-4111-8111-111111111111",
    amount: { currency_code: "EUR", value: "12.99" },
  },
};

function mockSql(input: {
  transactionRows: unknown[];
  eventExists?: boolean;
}): Sql {
  const query = Object.assign(
    async () => (input.eventExists ? [{ id: "existing" }] : []),
    {
      transaction: async () => [input.transactionRows],
    },
  );
  return query as unknown as Sql;
}

describe("resolveWebhookOrderLookup", () => {
  it("uses custom_id when it is a valid UUID", () => {
    const lookup = resolveWebhookOrderLookup({
      id: "evt",
      event_type: "PAYMENT.CAPTURE.COMPLETED",
      resource: {
        custom_id: "11111111-1111-4111-8111-111111111111",
      },
    });
    assert.deepEqual(lookup, {
      kind: "order_uuid",
      orderId: "11111111-1111-4111-8111-111111111111",
    });
  });

  it("falls back to PayPal order id when custom_id is not a UUID", () => {
    const lookup = resolveWebhookOrderLookup({
      id: "evt",
      event_type: "PAYMENT.CAPTURE.COMPLETED",
      resource: {
        custom_id: "INVOICE-999",
        supplementary_data: { related_ids: { order_id: "PAYPAL-ORDER-42" } },
      },
    });
    assert.deepEqual(lookup, {
      kind: "paypal_order_id",
      paypalOrderId: "PAYPAL-ORDER-42",
    });
  });
});

describe("captureCompletedMayUpdatePaymentStatus", () => {
  it("blocks updates once an order is paid or refunded", () => {
    assert.equal(captureCompletedMayUpdatePaymentStatus("paid"), false);
    assert.equal(captureCompletedMayUpdatePaymentStatus("refunded"), false);
    assert.equal(captureCompletedMayUpdatePaymentStatus("partially_refunded"), false);
    assert.equal(captureCompletedMayUpdatePaymentStatus("pending"), true);
    assert.equal(captureCompletedMayUpdatePaymentStatus("failed"), true);
  });
});

describe("canApplyCaptureDeniedToStatus", () => {
  it("rejects downgrading paid or refunded orders", () => {
    assert.equal(canApplyCaptureDeniedToStatus("paid"), false);
    assert.equal(canApplyCaptureDeniedToStatus("refunded"), false);
    assert.equal(canApplyCaptureDeniedToStatus("partially_refunded"), false);
    assert.equal(canApplyCaptureDeniedToStatus("pending"), true);
    assert.equal(canApplyCaptureDeniedToStatus("failed"), true);
  });
});

describe("processPayPalWebhookInTransaction", () => {
  it("returns 500 when the transaction throws so PayPal can retry after rollback", async () => {
    const sql = {
      transaction: () => {
        throw new Error("transaction rolled back");
      },
    } as unknown as Sql;

    const outcome = await processPayPalWebhookInTransaction(sql, sampleEvent);
    assert.deepEqual(outcome, { ok: false, status: 500 });
  });

  it("returns duplicate when event_id already exists", async () => {
    const sql = mockSql({
      transactionRows: [
        {
          inserted_count: 0,
          order_id: null,
          order_number: null,
          paypal_order_id: null,
          total_cents: null,
          payment_status: null,
          paypal_capture_id: null,
        },
      ],
      eventExists: true,
    });

    const outcome = await processPayPalWebhookInTransaction(sql, sampleEvent);
    assert.deepEqual(outcome, { ok: true, duplicate: true });
  });

  it("treats a newly inserted event as successful processing", async () => {
    const sql = mockSql({
      transactionRows: [
        {
          inserted_count: 1,
          order_id: "11111111-1111-4111-8111-111111111111",
          order_number: "ORD-1",
          paypal_order_id: "PP-1",
          total_cents: 1299,
          payment_status: "paid",
          paypal_capture_id: "CAPTURE-1",
        },
      ],
    });

    const outcome = await processPayPalWebhookInTransaction(sql, sampleEvent);
    assert.deepEqual(outcome, { ok: true });
  });
});