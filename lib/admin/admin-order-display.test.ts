import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  adminOrderPrepTimeLabel,
  adminOrderRefundPillLabel,
  adminOrderRequestedTimeLabel,
  formatMobileOrderStamp,
} from "@/lib/admin/admin-order-display";
import type { AdminOrderRow } from "@/lib/ordering/admin-orders";

function minimalOrder(overrides: Partial<AdminOrderRow> = {}): AdminOrderRow {
  return {
    id: "id",
    order_number: "ADR-1",
    status: "pending",
    fulfillment_type: "pickup",
    requested_time_type: "asap",
    requested_for: null,
    customer_name: "Test",
    customer_phone: "+491234",
    customer_email: null,
    delivery_street: null,
    delivery_house_number: null,
    delivery_postal_code: null,
    delivery_city: null,
    delivery_floor_notes: null,
    delivery_zone_name: null,
    payment_method: "cash",
    payment_status: null,
    subtotal_cents: 1000,
    delivery_fee_cents: 0,
    total_cents: 1000,
    customer_notes: null,
    estimated_minutes: null,
    rejection_reason: null,
    created_at: "2026-12-20T19:30:00.000Z",
    updated_at: "2026-12-20T19:30:00.000Z",
    items: [],
    ...overrides,
  };
}

describe("formatMobileOrderStamp", () => {
  it("formats Berlin local time and date", () => {
    const label = formatMobileOrderStamp("2026-12-20T19:30:00.000Z");
    assert.match(label, /^\d{2}:\d{2} - \d{2}\/\d{2}\/\d{2}$/);
  });
});

describe("adminOrderRefundPillLabel", () => {
  it("does not show a pill for unpaid or paid cash orders", () => {
    assert.equal(adminOrderRefundPillLabel(minimalOrder()), null);
    assert.equal(
      adminOrderRefundPillLabel(minimalOrder({ payment_status: "paid" })),
      null,
    );
    assert.equal(
      adminOrderRefundPillLabel(minimalOrder({ payment_status: "unpaid" })),
      null,
    );
  });

  it("shows Refunded when applicable", () => {
    assert.equal(
      adminOrderRefundPillLabel(minimalOrder({ payment_status: "refunded" })),
      "Refunded",
    );
  });
});

describe("adminOrderRequestedTimeLabel", () => {
  it("returns ASAP for asap orders", () => {
    assert.equal(adminOrderRequestedTimeLabel(minimalOrder()), "ASAP");
  });
});

describe("adminOrderPrepTimeLabel", () => {
  it("omits tilde before estimated minutes", () => {
    assert.equal(
      adminOrderPrepTimeLabel(minimalOrder({ estimated_minutes: 45 })),
      "45 min",
    );
  });
});