import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  formatPosOrderNotificationBody,
  formatPosOrderNotificationTitle,
  formatPosOrdersNotificationBody,
  formatPosOrdersSummaryNotificationTitle,
  notifyPosNewPendingOrders,
  posDesktopNotificationOptions,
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

describe("POS desktop notification delivery", () => {
  it("marks notifications silent so the OS does not stack a second chime", () => {
    const opts = posDesktopNotificationOptions({
      body: "Test",
      tag: "t1",
    });
    assert.equal(opts.silent, true);
    assert.equal(opts.body, "Test");
  });

  it("skips desktop notifications when alerts are off", () => {
    const order = row({ id: "x9" });
    let constructed = 0;
    const original = globalThis.Notification;
    // @ts-expect-error test stub
    globalThis.Notification = class {
      constructor() {
        constructed += 1;
      }
    };
    Object.defineProperty(globalThis.Notification, "permission", {
      configurable: true,
      value: "granted",
    });
    try {
      notifyPosNewPendingOrders([order], { alertsEnabled: false });
      assert.equal(constructed, 0);
      notifyPosNewPendingOrders([order], { alertsEnabled: true });
      assert.equal(constructed, 1);
    } finally {
      globalThis.Notification = original;
    }
  });
});