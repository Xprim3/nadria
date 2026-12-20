import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  formatPosOrderNotificationBody,
  formatPosOrderNotificationTitle,
  formatPosOrdersNotificationBody,
  formatPosOrdersSummaryNotificationTitle,
} from "@/lib/admin/pos-notifications";
import type { AdminOrderRow } from "@/lib/ordering/admin-orders";

function row(
  partial: Partial<AdminOrderRow> & Pick<AdminOrderRow, "id">,
): AdminOrderRow {
  return {
    order_number: "2042",
    status: "pending",
    fulfillment_type: "delivery",
    requested_time_type: "asap",
    requested_for: null,
    customer_name: "Sam Taylor",
    customer_phone: "123",
    customer_email: null,
    delivery_street: null,
    delivery_house_number: null,
    delivery_postal_code: null,
    delivery_city: null,
    delivery_floor_notes: null,
    delivery_zone_name: null,
    payment_method: "cash",
    subtotal_cents: 1500,
    delivery_fee_cents: 300,
    total_cents: 1800,
    customer_notes: null,
    estimated_minutes: null,
    rejection_reason: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    items: [],
    ...partial,
  };
}

describe("POS desktop notification copy", () => {
  it("formats a single order title and body", () => {
    const order = row({ id: "x1" });
    assert.equal(formatPosOrderNotificationTitle(order), "New Order #2042");
    assert.equal(
      formatPosOrderNotificationBody(order),
      "Delivery · €18.00 · Sam Taylor",
    );
  });

  it("formats a batch summary", () => {
    const orders = [
      row({ id: "x1" }),
      row({ id: "x2", order_number: "2043", customer_name: "Jamie" }),
    ];
    assert.equal(formatPosOrdersSummaryNotificationTitle(2), "New Orders (2)");
    assert.equal(
      formatPosOrdersNotificationBody(orders),
      "Delivery · €18.00 · Sam Taylor (+1 more)",
    );
  });
});