import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { AdminOrderRow } from "@/lib/ordering/admin-orders";
import {
  buildAdminOrderActiveDisplayNumberById,
  formatAdminOrderQueueDisplayLabel,
  parseAdminOrderSequentialNumber,
} from "@/lib/admin/admin-order-sequential";

function minimalOrder(
  overrides: Partial<AdminOrderRow> & Pick<AdminOrderRow, "id">,
): AdminOrderRow {
  return {
    order_number: "ADR-20261220-001",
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
    created_at: "2026-12-20T12:00:00.000Z",
    updated_at: "2026-12-20T12:00:00.000Z",
    items: [],
    ...overrides,
  };
}

describe("parseAdminOrderSequentialNumber", () => {
  it("reads trailing sequence from ADR daily numbers", () => {
    assert.equal(parseAdminOrderSequentialNumber("ADR-20261220-001"), 1);
    assert.equal(parseAdminOrderSequentialNumber("ADR-20261220-005"), 5);
    assert.equal(parseAdminOrderSequentialNumber("ADR-20261220-120"), 120);
  });

  it("returns null when no trailing sequence exists", () => {
    assert.equal(parseAdminOrderSequentialNumber("ADR-CUSTOM"), null);
    assert.equal(parseAdminOrderSequentialNumber(""), null);
  });
});

describe("formatAdminOrderQueueDisplayLabel", () => {
  it("formats a queue position as #N", () => {
    assert.equal(formatAdminOrderQueueDisplayLabel(3), "#3");
  });

  it("returns null for inactive or missing numbers", () => {
    assert.equal(formatAdminOrderQueueDisplayLabel(null), null);
    assert.equal(formatAdminOrderQueueDisplayLabel(undefined), null);
  });
});

describe("buildAdminOrderActiveDisplayNumberById", () => {
  it("gives a lone active order #1 when many completed orders exist", () => {
    const completed = Array.from({ length: 6 }, (_, index) =>
      minimalOrder({
        id: `done-${index}`,
        order_number: `ADR-20261220-${String(index + 1).padStart(3, "0")}`,
        status: "completed",
        created_at: `2026-12-20T10:0${index}:00.000Z`,
      }),
    );
    const active = minimalOrder({
      id: "active",
      order_number: "ADR-20261220-007",
      status: "preparing",
      created_at: "2026-12-20T18:00:00.000Z",
    });
    const map = buildAdminOrderActiveDisplayNumberById([...completed, active]);
    assert.equal(map.get("active"), 1);
    assert.equal(map.get("done-0"), undefined);
  });

  it("numbers three active orders oldest-first as #1 #2 #3", () => {
    const orders = [
      minimalOrder({
        id: "newest",
        status: "ready",
        created_at: "2026-12-20T15:00:00.000Z",
      }),
      minimalOrder({
        id: "oldest",
        status: "pending",
        created_at: "2026-12-20T12:00:00.000Z",
      }),
      minimalOrder({
        id: "middle",
        status: "confirmed",
        created_at: "2026-12-20T13:30:00.000Z",
      }),
    ];
    const map = buildAdminOrderActiveDisplayNumberById(orders);
    assert.equal(map.get("oldest"), 1);
    assert.equal(map.get("middle"), 2);
    assert.equal(map.get("newest"), 3);
  });

  it("omits completed and cancelled orders from the map", () => {
    const orders = [
      minimalOrder({ id: "active", status: "pending" }),
      minimalOrder({ id: "done", status: "completed" }),
      minimalOrder({ id: "cancelled", status: "cancelled" }),
    ];
    const map = buildAdminOrderActiveDisplayNumberById(orders);
    assert.equal(map.get("active"), 1);
    assert.equal(map.get("done"), undefined);
    assert.equal(map.get("cancelled"), undefined);
  });
});