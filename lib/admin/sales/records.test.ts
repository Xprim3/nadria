import assert from "node:assert/strict";
import { it } from "node:test";
import { financialCsv, financialReport, type FinancialOrder } from "./records";
const day = "2026-12-31";
const item = {
  id: "i",
  number: "1",
  name: "=test",
  quantity: 2,
  unit_cents: 500,
  vat_percent: 7,
  extras: [],
};
const order: FinancialOrder = {
  id: "o",
  order_number: "42",
  created_at: day,
  updated_at: day,
  berlin_day: day,
  paid_at: day,
  fulfillment_type: "delivery",
  status: "completed",
  payment_status: "partially_refunded",
  payment_method: "cash",
  paypal_order_id: null,
  paypal_capture_id: null,
  subtotal_cents: 1500,
  delivery_fee_cents: 200,
  total_cents: 1700,
  refunded_cents: 500,
  events: [],
  items: [item, { ...item, id: "j", quantity: 1, vat_percent: 19 }],
};
it("counts fees and partial refunds once across mixed VAT items", () => {
  const r = financialReport([order], day, day, "all");
  assert.equal(r.sales_incl_vat_cents, 1200);
  assert.equal(r.review_count, 0);
  const csv = financialCsv(r);
  assert.equal(csv.match(/1200/g)?.length, 1);
  assert.ok(csv.includes("'=test"));
  assert.deepEqual(
    csv.split("\r\n").map((l) => l.split(";").length),
    [27, 27, 27],
  );
});
it("retains cancelled orders and flags missing details and unsettled payments", () => {
  const r = financialReport(
    [{ ...order, status: "cancelled", items: [] }],
    day,
    day,
    "all",
  );
  assert.equal(r.sales_incl_vat_cents, 0);
  assert.deepEqual(r.orders[0].flags, [
    "check_items",
    "cancelled_with_payment",
  ]);
  assert.equal(financialCsv(r).split("\r\n").length, 2);
});
it("balances VAT estimates and excludes partially refunded orders across years", () => {
  const r = financialReport(
    [
      order,
      {
        ...order,
        id: "b",
        berlin_day: "2027-01-01",
        payment_status: "paid",
        refunded_cents: 0,
      },
    ],
    day,
    "2027-01-01",
    "all",
  );
  assert.deepEqual(
    r.yearly.map((g) => g.sales_cents),
    [1200, 1700],
  );
  assert.deepEqual(
    r.monthly.map((g) => g.period),
    ["2026-12", "2027-01"],
  );
  assert.deepEqual(
    r.vat.map((b) => b.vat_cents),
    [65, 80],
  );
  assert.equal(r.unallocated_cents, 1400);
  assert.equal(
    r.unallocated_cents + r.vat.reduce((s, b) => s + b.gross_cents, 0),
    r.sales_incl_vat_cents,
  );
});
