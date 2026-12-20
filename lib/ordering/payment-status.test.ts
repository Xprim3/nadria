import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  adminPendingCountsTowardAlert,
  isOrderVisibleInAdminQueues,
} from "@/lib/ordering/payment-status";
import { groupOrdersForPos } from "@/lib/admin/pos-buckets";
import type { AdminOrderRow } from "@/lib/ordering/admin-orders";

function row(
  partial: Partial<AdminOrderRow> & Pick<AdminOrderRow, "id" | "payment_method">,
): AdminOrderRow {
  return {
    order_number: "A-1",
    status: "pending",
    fulfillment_type: "pickup",
    requested_time_type: "asap",
    requested_for: null,
    customer_name: "Guest",
    customer_phone: "123",
    customer_email: null,
    delivery_street: null,
    delivery_house_number: null,
    delivery_postal_code: null,
    delivery_city: null,
    delivery_floor_notes: null,
    delivery_zone_name: null,
    subtotal_cents: 1000,
    delivery_fee_cents: 0,
    total_cents: 1000,
    customer_notes: null,
    estimated_minutes: null,
    rejection_reason: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    items: [],
    ...partial,
  };
}

describe("admin queue payment visibility", () => {
  it("hides unpaid or failed PayPal orders and keeps cash and paid PayPal", () => {
    assert.equal(
      isOrderVisibleInAdminQueues({ payment_method: "cash", payment_status: "unpaid" }),
      true,
    );
    assert.equal(
      isOrderVisibleInAdminQueues({ payment_method: "paypal", payment_status: "paid" }),
      true,
    );
    assert.equal(
      isOrderVisibleInAdminQueues({ payment_method: "paypal", payment_status: "pending" }),
      false,
    );
    assert.equal(
      isOrderVisibleInAdminQueues({ payment_method: "paypal", payment_status: "failed" }),
      false,
    );
  });

  it("excludes hidden PayPal pending orders from POS pending buckets and alerts", () => {
    const visible = [
      row({ id: "cash-1", payment_method: "cash" }),
      row({ id: "paid-pp", payment_method: "paypal", payment_status: "paid" }),
    ];
    const hidden = row({
      id: "pending-pp",
      payment_method: "paypal",
      payment_status: "pending",
    });

    const filtered = [...visible, hidden].filter(isOrderVisibleInAdminQueues);
    const buckets = groupOrdersForPos(filtered);
    assert.deepEqual(
      buckets.pending.map((o) => o.id),
      ["cash-1", "paid-pp"],
    );
    assert.equal(
      filtered.filter((o) =>
        adminPendingCountsTowardAlert({
          status: o.status,
          payment_method: o.payment_method,
          payment_status: o.payment_status ?? null,
        }),
      ).length,
      2,
    );
  });
});