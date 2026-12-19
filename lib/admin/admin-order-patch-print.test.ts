import assert from "node:assert/strict";
import test from "node:test";
import {
  orderForPrintAfterAccept,
  shouldPromptPrintAfterSuccessfulPatch,
} from "@/lib/admin/admin-order-patch-print";
import type { AdminOrderRow } from "@/lib/ordering/admin-orders";

const row: AdminOrderRow = {
  id: "abc",
  order_number: "X-1",
  status: "confirmed",
  fulfillment_type: "pickup",
  requested_time_type: "asap",
  requested_for: null,
  customer_name: "Guest",
  customer_phone: "+490000",
  customer_email: null,
  delivery_street: null,
  delivery_house_number: null,
  delivery_postal_code: null,
  delivery_city: null,
  delivery_floor_notes: null,
  delivery_zone_name: null,
  payment_method: "card",
  subtotal_cents: 1000,
  delivery_fee_cents: 0,
  total_cents: 1000,
  customer_notes: null,
  estimated_minutes: 30,
  rejection_reason: null,
  created_at: "2026-12-19T12:00:00.000Z",
  updated_at: "2026-12-19T12:00:00.000Z",
  items: [],
};

test("shouldPromptPrintAfterSuccessfulPatch only when accept succeeds", () => {
  assert.equal(
    shouldPromptPrintAfterSuccessfulPatch(
      { action: "accept" },
      { ok: true },
    ),
    true,
  );
  assert.equal(
    shouldPromptPrintAfterSuccessfulPatch(
      { action: "accept" },
      { ok: false, status: 409, conflict: true },
    ),
    false,
  );
  assert.equal(
    shouldPromptPrintAfterSuccessfulPatch(
      { action: "accept" },
      { ok: false, status: 500, conflict: false },
    ),
    false,
  );
  assert.equal(
    shouldPromptPrintAfterSuccessfulPatch(
      { action: "advance", target: "preparing" },
      { ok: true },
    ),
    false,
  );
});

test("orderForPrintAfterAccept returns refreshed row by id", () => {
  assert.deepEqual(orderForPrintAfterAccept([row], "abc"), row);
  assert.equal(orderForPrintAfterAccept([row], "missing"), null);
});