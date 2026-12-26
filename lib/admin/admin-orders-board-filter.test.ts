import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  adminOrdersBoardActiveCount,
  filterAdminOrdersBoardByStatus,
  partitionAdminOrdersBoardByStatus,
} from "@/lib/admin/admin-orders-board-filter";
import type { AdminOrderRow } from "@/lib/ordering/admin-orders";

function row(status: AdminOrderRow["status"], id?: string): AdminOrderRow {
  const rowId = id ?? status;
  return {
    id: rowId,
    order_number: `ADR-1-${rowId}`,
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
  };
}

describe("filterAdminOrdersBoardByStatus", () => {
  const orders = [
    row("pending", "p"),
    row("preparing", "a"),
    row("completed", "c"),
    row("cancelled", "x"),
  ];

  it("all excludes completed and cancelled", () => {
    const filtered = filterAdminOrdersBoardByStatus(orders, "all");
    assert.deepEqual(
      filtered.map((o) => o.id),
      ["p", "a"],
    );
  });

  it("completed includes done statuses only", () => {
    const filtered = filterAdminOrdersBoardByStatus(orders, "completed");
    assert.deepEqual(
      filtered.map((o) => o.id),
      ["c", "x"],
    );
  });
});

describe("partitionAdminOrdersBoardByStatus", () => {
  it("allActive merges pending and active only", () => {
    const parts = partitionAdminOrdersBoardByStatus([
      row("pending", "p"),
      row("ready", "r"),
      row("completed", "c"),
    ]);
    assert.equal(parts.allActive.length, 2);
    assert.equal(adminOrdersBoardActiveCount(parts.allActive), 2);
  });
});