import assert from "node:assert/strict";
import test from "node:test";
import {
  ADMIN_PRINT_RECEIPT_HOST_ID,
  ADMIN_PRINT_RECEIPT_PORTAL_ID,
  A4_ORDER_RECEIPT_PRINT_ROOT_ID,
  A4_RECEIPT_PRINT_CSS,
  formatModifierLine,
  orderItemLineTotalCents,
  receiptDeliveryAddressBlock,
  receiptFulfillmentHeadline,
  receiptPaymentLabel,
  receiptRequestedTimeLabel,
  receiptStatusLabel,
} from "@/lib/admin/admin-print-receipt";
import type { AdminOrderRow } from "@/lib/ordering/admin-orders";

function sampleOrder(overrides: Partial<AdminOrderRow> = {}): AdminOrderRow {
  return {
    id: "order-1",
    order_number: "A-1001",
    status: "confirmed",
    fulfillment_type: "delivery",
    requested_time_type: "asap",
    requested_for: null,
    customer_name: "Maria Rossi",
    customer_phone: "+49123456789",
    customer_email: "maria@example.com",
    delivery_street: "Hauptstr.",
    delivery_house_number: "12",
    delivery_postal_code: "54293",
    delivery_city: "Trier",
    delivery_floor_notes: "3rd floor",
    delivery_zone_name: "Trier",
    payment_method: "cash",
    subtotal_cents: 1800,
    delivery_fee_cents: 300,
    total_cents: 2100,
    customer_notes: "Ring twice",
    estimated_minutes: 45,
    rejection_reason: null,
    created_at: "2026-12-19T18:00:00.000Z",
    updated_at: "2026-12-19T18:05:00.000Z",
    items: [
      {
        id: "line-1",
        name_snapshot: "Margherita",
        item_number_snapshot: "P1",
        unit_price_cents: 900,
        vat_rate_snapshot: 7,
        quantity: 2,
        item_notes: "Well done",
        modifiers: [
          {
            group_name_snapshot: "Extras",
            option_name_snapshot: "Mozzarella",
            price_cents_snapshot: 150,
          },
        ],
      },
    ],
    ...overrides,
  };
}

test("A4 print CSS targets receipt root and A4 page size", () => {
  assert.match(A4_RECEIPT_PRINT_CSS, /@page \{ size: A4 portrait/);
  assert.match(A4_RECEIPT_PRINT_CSS, new RegExp(`#${A4_ORDER_RECEIPT_PRINT_ROOT_ID}`));
  assert.match(A4_RECEIPT_PRINT_CSS, new RegExp(`#${ADMIN_PRINT_RECEIPT_PORTAL_ID}`));
  assert.match(A4_RECEIPT_PRINT_CSS, new RegExp(`#${ADMIN_PRINT_RECEIPT_HOST_ID}`));
  assert.match(A4_RECEIPT_PRINT_CSS, /max-width: 186mm/);
  assert.match(A4_RECEIPT_PRINT_CSS, /html,\s*body[\s\S]*background: #ffffff !important/);
  assert.match(
    A4_RECEIPT_PRINT_CSS,
    new RegExp(
      `body > \\*:not\\(#${ADMIN_PRINT_RECEIPT_PORTAL_ID}\\)[\\s\\S]*display: none !important`,
    ),
  );
  assert.match(A4_RECEIPT_PRINT_CSS, /position: static !important/);
  assert.match(
    A4_RECEIPT_PRINT_CSS,
    new RegExp(`#${ADMIN_PRINT_RECEIPT_PORTAL_ID}[\\s\\S]*display: block !important`),
  );
  assert.match(A4_RECEIPT_PRINT_CSS, /\.receipt-order-notes/);
  assert.doesNotMatch(A4_RECEIPT_PRINT_CSS, /admin-print-receipt-screen-only/);
});

test("receipt formatters expose fulfillment, payment, and status", () => {
  const order = sampleOrder();
  assert.equal(receiptFulfillmentHeadline("delivery"), "DELIVERY");
  assert.equal(receiptFulfillmentHeadline("pickup"), "PICKUP");
  assert.equal(receiptPaymentLabel("cash"), "Cash");
  assert.equal(receiptPaymentLabel("card"), "Card");
  assert.equal(receiptStatusLabel("preparing"), "Preparing");
  assert.equal(receiptRequestedTimeLabel(order), "ASAP");
  assert.ok(receiptDeliveryAddressBlock(order)?.includes("Hauptstr. 12"));
});

test("modifier line includes optional price suffix", () => {
  assert.equal(
    formatModifierLine({
      group_name_snapshot: "Extras",
      option_name_snapshot: "Olives",
      price_cents_snapshot: 0,
    }),
    "+ Olives",
  );
  assert.match(
    formatModifierLine({
      group_name_snapshot: "Extras",
      option_name_snapshot: "Mozzarella",
      price_cents_snapshot: 150,
    }),
    /\+ Mozzarella \(\+/,
  );
});

test("orderItemLineTotalCents multiplies unit total by quantity", () => {
  const order = sampleOrder();
  assert.equal(orderItemLineTotalCents(order.items[0]!), 1800);
});