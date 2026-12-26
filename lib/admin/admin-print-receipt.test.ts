import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import {
  ADMIN_PRINT_RECEIPT_HOST_ID,
  ADMIN_PRINT_RECEIPT_PORTAL_ID,
  A4_ORDER_RECEIPT_PRINT_ROOT_ID,
  formatModifierLine,
  orderItemLineTotalCents,
  receiptDeliveryAddressBlock,
  receiptFulfillmentHeadline,
  receiptFulfillmentTimeLine,
  receiptPaymentBannerHeadline,
  receiptPaymentLabel,
  receiptRequestedTimeLabel,
  receiptStatusLabel,
} from "@/lib/admin/admin-print-receipt";
import type { AdminOrderRow } from "@/lib/ordering/admin-orders";

const GLOBALS_CSS = readFileSync(
  join(process.cwd(), "app", "globals.css"),
  "utf8",
);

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

test("globals.css has top-level @page and admin receipt print scoping", () => {
  const beforeMediaPrint = GLOBALS_CSS.split("@media print {")[0] ?? "";
  assert.match(beforeMediaPrint, /@page\s*\{\s*size:\s*A4 portrait/);
  assert.doesNotMatch(GLOBALS_CSS, /@media print\s*\{[^}]*@page\s*\{/);

  assert.match(
    GLOBALS_CSS,
  /body\[data-admin-receipt-print="true"\]\s*>\s*\*:not\(#admin-print-receipt-portal\)/,
  );
  assert.match(
    GLOBALS_CSS,
    new RegExp(`#${A4_ORDER_RECEIPT_PRINT_ROOT_ID}`),
  );
  assert.match(
    GLOBALS_CSS,
    new RegExp(`#${ADMIN_PRINT_RECEIPT_PORTAL_ID}`),
  );
  assert.match(GLOBALS_CSS, new RegExp(`#${ADMIN_PRINT_RECEIPT_HOST_ID}`));
  assert.match(GLOBALS_CSS, /max-width: 180mm/);
  assert.match(GLOBALS_CSS, /margin: 16mm 14mm 14mm/);
  assert.match(GLOBALS_CSS, /\.receipt-payment-banner/);
  assert.match(GLOBALS_CSS, /\.receipt-delivery-address/);
  assert.match(
    GLOBALS_CSS,
    /html:has\(body\[data-admin-receipt-print="true"\]\)[\s\S]*background: #ffffff !important/,
  );
  assert.match(GLOBALS_CSS, /position: static !important/);
  assert.match(
    GLOBALS_CSS,
    new RegExp(
      `body\\[data-admin-receipt-print="true"\\] #${ADMIN_PRINT_RECEIPT_PORTAL_ID}[\\s\\S]*display: block !important`,
    ),
  );
  assert.match(GLOBALS_CSS, /\.receipt-order-notes/);
  assert.doesNotMatch(GLOBALS_CSS, /admin-print-receipt-screen-only/);
});

test("receipt formatters expose fulfillment, payment, and status", () => {
  const order = sampleOrder();
  assert.equal(receiptFulfillmentHeadline("delivery"), "DELIVERY");
  assert.equal(receiptFulfillmentHeadline("pickup"), "PICKUP");
  assert.equal(receiptPaymentLabel("cash"), "Cash");
  assert.equal(receiptPaymentLabel("card"), "Card");
  assert.equal(receiptPaymentLabel("paypal", "paid"), "Paid · PayPal/Card");
  assert.equal(receiptStatusLabel("preparing"), "Preparing");
  assert.equal(receiptStatusLabel("confirmed"), "Preparing");
  assert.equal(receiptRequestedTimeLabel(order), "ASAP");
  assert.ok(receiptDeliveryAddressBlock(order)?.includes("Hauptstr. 12"));
});

test("receipt payment banner headline matches payment method and status", () => {
  assert.equal(receiptPaymentBannerHeadline("cash"), "Cash Payment");
  assert.equal(receiptPaymentBannerHeadline("card"), "Card Payment");
  assert.equal(receiptPaymentBannerHeadline("paypal", "paid"), "Paid Online");
  assert.equal(receiptPaymentBannerHeadline("paypal", "pending"), "Payment Pending");
  assert.equal(receiptPaymentBannerHeadline("paypal", "failed"), "Payment Failed");
  assert.equal(receiptPaymentBannerHeadline("cash", "refunded"), "Refunded");
});

test("receipt fulfillment time line omits ASAP and estimated filler", () => {
  const deliveryEta = sampleOrder({
    fulfillment_type: "delivery",
    estimated_minutes: 45,
  });
  assert.equal(receiptFulfillmentTimeLine(deliveryEta), "Delivery · 45 min");

  const pickupEta = sampleOrder({
    fulfillment_type: "pickup",
    estimated_minutes: 20,
  });
  assert.equal(receiptFulfillmentTimeLine(pickupEta), "Pickup · 20 min");

  const scheduled = sampleOrder({
    requested_time_type: "scheduled",
    requested_for: "2026-12-20T17:30:00.000Z",
    estimated_minutes: null,
  });
  assert.match(receiptFulfillmentTimeLine(scheduled), /^Delivery · /);

  const asapNoEta = sampleOrder({ estimated_minutes: null });
  assert.equal(receiptFulfillmentTimeLine(asapNoEta), "Delivery");
});

test("receipt user-facing strings contain no em or en dashes", () => {
  const samples = [
    receiptPaymentBannerHeadline("paypal", "paid"),
    receiptPaymentBannerHeadline("cash"),
    receiptFulfillmentTimeLine(sampleOrder({ estimated_minutes: 30 })),
    receiptPaymentLabel("paypal", "paid"),
  ];
  for (const text of samples) {
    assert.doesNotMatch(text, /[\u2013\u2014]/);
  }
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