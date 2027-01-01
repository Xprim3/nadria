import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { AdminOrderRow } from "@/lib/ordering/admin-orders";
import {
  filterPosOrdersForMobile,
  groupOrdersForPos,
  posActiveCount,
} from "@/lib/admin/pos-buckets";

function row(status: AdminOrderRow["status"], id: string): AdminOrderRow {
  return {
    id,
    order_number: id,
    status,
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
    subtotal_cents: 1000,
    delivery_fee_cents: 0,
    total_cents: 1000,
    customer_notes: null,
    estimated_minutes: null,
    rejection_reason: null,
    created_at: "2026-12-18T12:00:00.000Z",
    updated_at: "2026-12-18T12:00:00.000Z",
    items: [],
  };
}

describe("groupOrdersForPos", () => {
  it("splits orders into POS columns", () => {
    const orders = [
      row("pending", "p1"),
      row("confirmed", "k1"),
      row("preparing", "k2"),
      row("ready", "r1"),
      row("out_for_delivery", "r2"),
      row("completed", "d1"),
      row("cancelled", "d2"),
    ];
    const buckets = groupOrdersForPos(orders);
    assert.deepEqual(
      buckets.pending.map((o) => o.id),
      ["p1"],
    );
    assert.deepEqual(buckets.inKitchen.map((o) => o.id).sort(), ["k1", "k2"]);
    assert.deepEqual(buckets.readyDelivery.map((o) => o.id).sort(), [
      "r1",
      "r2",
    ]);
  });
});

describe("filterPosOrdersForMobile", () => {
  const buckets = groupOrdersForPos([
    row("pending", "p1"),
    row("preparing", "k1"),
    row("ready", "r1"),
    row("completed", "c1"),
  ]);

  it("filters all active columns", () => {
    const active = filterPosOrdersForMobile(buckets, "all_active");
    assert.deepEqual(active.map((o) => o.id).sort(), ["k1", "p1", "r1"]);
  });

  it("excludes cancelled and completed tickets from Live POS", () => {
    const finished = groupOrdersForPos([
      row("completed", "done"),
      row("cancelled", "cancel"),
    ]);
    assert.deepEqual(filterPosOrdersForMobile(finished, "all_active"), []);
    assert.equal(posActiveCount(finished), 0);
    assert.equal(Object.values(finished).flat().length, 0);
  });
});

describe("posActiveCount", () => {
  it("counts non-terminal active tickets", () => {
    const buckets = groupOrdersForPos([
      row("pending", "p"),
      row("confirmed", "c"),
      row("completed", "d"),
    ]);
    assert.equal(posActiveCount(buckets), 2);
  });
});
