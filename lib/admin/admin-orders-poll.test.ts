import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  createPendingChimeState,
  detectNewPendingOrders,
  processNewPendingForChime,
} from "@/lib/admin/admin-orders-poll";
import type { AdminOrderRow } from "@/lib/ordering/admin-orders";

function row(
  partial: Partial<AdminOrderRow> & Pick<AdminOrderRow, "id">,
): AdminOrderRow {
  return {
    order_number: "1001",
    status: "pending",
    fulfillment_type: "pickup",
    requested_time_type: "asap",
    requested_for: null,
    customer_name: "Alex",
    customer_phone: "123",
    customer_email: null,
    delivery_street: null,
    delivery_house_number: null,
    delivery_postal_code: null,
    delivery_city: null,
    delivery_floor_notes: null,
    delivery_zone_name: null,
    payment_method: "cash",
    subtotal_cents: 1200,
    delivery_fee_cents: 0,
    total_cents: 1200,
    customer_notes: null,
    estimated_minutes: null,
    rejection_reason: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    items: [],
    ...partial,
  };
}

describe("detectNewPendingOrders", () => {
  it("returns no rows on the first poll bootstrap", () => {
    const state = createPendingChimeState();
    const orders = [row({ id: "a" })];
    const found = detectNewPendingOrders(orders, state);
    assert.equal(found.length, 0);
    assert.equal(state.bootstrapped, true);
    assert.equal(state.seenPendingIds.has("a"), true);
  });

  it("returns newly arrived pending rows after bootstrap", () => {
    const state = createPendingChimeState();
    detectNewPendingOrders([row({ id: "a" })], state);
    const found = detectNewPendingOrders(
      [row({ id: "a" }), row({ id: "b", order_number: "1002" })],
      state,
    );
    assert.equal(found.length, 1);
    assert.equal(found[0]?.id, "b");
  });

  it("ignores unpaid PayPal orders that are not actionable yet", () => {
    const state = createPendingChimeState();
    detectNewPendingOrders([row({ id: "a" })], state);
    const found = detectNewPendingOrders(
      [
        row({
          id: "paypal-pending",
          payment_method: "paypal",
          payment_status: "pending",
        }),
      ],
      state,
    );
    assert.equal(found.length, 0);
  });
});

describe("processNewPendingForChime", () => {
  it("plays chime only when sound is on and returns new rows", () => {
    const state = createPendingChimeState();
    detectNewPendingOrders([row({ id: "a" })], state);
    let chimes = 0;
    const newlyArrived = processNewPendingForChime(
      [row({ id: "a" }), row({ id: "b" })],
      state,
      true,
      () => {
        chimes += 1;
      },
    );
    assert.equal(newlyArrived.length, 1);
    assert.equal(newlyArrived[0]?.id, "b");
    assert.equal(chimes, 1);
  });

  it("still returns new rows when sound is off", () => {
    const state = createPendingChimeState();
    detectNewPendingOrders([row({ id: "a" })], state);
    let chimes = 0;
    const newlyArrived = processNewPendingForChime(
      [row({ id: "c" })],
      state,
      false,
      () => {
        chimes += 1;
      },
    );
    assert.equal(newlyArrived.length, 1);
    assert.equal(chimes, 0);
  });
});