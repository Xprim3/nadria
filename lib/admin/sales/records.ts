import { netSalesCents } from "./revenue";
import { neutralizeCsvCellValue } from "./csv";

export type FinancialOrder = {
  id: string;
  order_number: string;
  created_at: string;
  updated_at: string;
  paid_at: string | null;
  berlin_day: string;
  fulfillment_type: string;
  status: string;
  payment_method: string;
  payment_status: string | null;
  paypal_order_id: string | null;
  paypal_capture_id: string | null;
  subtotal_cents: number;
  delivery_fee_cents: number;
  total_cents: number;
  refunded_cents: number;
  items: {
    id: string;
    number: string | null;
    name: string;
    quantity: number;
    unit_cents: number;
    vat_percent: number | null;
    extras: unknown[];
  }[];
  events: unknown[];
};

export function financialReport(
  rows: FinancialOrder[],
  from: string,
  to: string,
  fulfillment: string,
) {
  const orders = rows.map((o) => {
    const flags: string[] = [];
    if (
      !o.items.length ||
      o.items.reduce((s, i) => s + i.quantity * i.unit_cents, 0) !==
        o.subtotal_cents
    )
      flags.push("check_items");
    if (o.subtotal_cents + o.delivery_fee_cents !== o.total_cents)
      flags.push("check_total");
    if (o.items.some((i) => i.vat_percent == null)) flags.push("missing_vat");
    if (
      o.refunded_cents > o.total_cents ||
      o.refunded_cents < 0 ||
      (o.payment_status === "paid" && o.refunded_cents !== 0) ||
      (o.payment_status === "refunded" && o.refunded_cents !== o.total_cents) ||
      (o.payment_status === "partially_refunded" &&
        !(o.refunded_cents > 0 && o.refunded_cents < o.total_cents))
    )
      flags.push("check_refund");
    if (
      o.status === "cancelled" &&
      ["paid", "partially_refunded"].includes(o.payment_status ?? "")
    )
      flags.push("cancelled_with_payment");
    if (
      o.status === "completed" &&
      (!o.payment_status ||
        !["paid", "partially_refunded", "refunded"].includes(o.payment_status))
    )
      flags.push("check_payment");
    if (o.payment_status === "paid" && !o.paid_at)
      flags.push("missing_paid_at");
    return { ...o, sales_incl_vat_cents: netSalesCents(o), flags };
  });
  function periods(length: number) {
    const groups = new Map<
      string,
      { period: string; count: number; sales_cents: number }
    >();
    for (const o of orders) {
      const period = o.berlin_day.slice(0, length);
      const group = groups.get(period) ?? { period, count: 0, sales_cents: 0 };
      group.count++;
      group.sales_cents += o.sales_incl_vat_cents;
      groups.set(period, group);
    }
    return [...groups.values()].sort((a, b) =>
      a.period.localeCompare(b.period),
    );
  }
  const vat = [7, 19].map((rate) => ({ rate, gross_cents: 0, vat_cents: 0 }));
  let unallocated_cents = 0;
  for (const o of orders) {
    const sales = o.sales_incl_vat_cents;
    if (!sales) continue;
    if (o.flags.length || o.refunded_cents || sales !== o.total_cents) {
      unallocated_cents += sales;
      continue;
    }
    unallocated_cents += o.delivery_fee_cents;
    for (const item of o.items) {
      const gross = item.quantity * item.unit_cents;
      const bucket = vat.find((b) => b.rate === item.vat_percent);
      if (!bucket) {
        unallocated_cents += gross;
        continue;
      }
      bucket.gross_cents += gross;
      bucket.vat_cents += Math.round(
        (gross * bucket.rate) / (100 + bucket.rate),
      );
    }
  }
  return {
    monthly: periods(7),
    yearly: periods(4),
    vat,
    unallocated_cents,
    from,
    to,
    fulfillment,
    generated_at: new Date().toISOString(),
    currency: "EUR",
    basis:
      "Berlin order date, current status. Refunds attributed to original orders. Extras included in unit prices.",
    count: orders.length,
    sales_incl_vat_cents: orders.reduce(
      (s, o) => s + o.sales_incl_vat_cents,
      0,
    ),
    review_count: orders.filter((o) => o.flags.length).length,
    orders,
  };
}

export type FinancialReport = ReturnType<typeof financialReport>;
function cell(v: unknown) {
  if (typeof v === "number") return String(v);
  return (
    '"' + neutralizeCsvCellValue(String(v ?? "")).replaceAll('"', '""') + '"'
  );
}
export function financialCsv(report: FinancialReport) {
  const lines = [
    "order_id;order_number;berlin_day;created_at;updated_at;paid_at;fulfillment;status;payment_method;payment_status;paypal_order_id;paypal_capture_id;subtotal_cents;delivery_fee_cents;total_cents;refunded_cents;sales_incl_vat_cents;review;events_json;item_id;item_number;item;quantity;unit_incl_extras_cents;line_cents;vat_percent;extras_json",
  ];
  for (const o of report.orders) {
    const once = [
      o.created_at,
      o.updated_at,
      o.paid_at,
      o.fulfillment_type,
      o.status,
      o.payment_method,
      o.payment_status,
      o.paypal_order_id,
      o.paypal_capture_id,
      o.subtotal_cents,
      o.delivery_fee_cents,
      o.total_cents,
      o.refunded_cents,
      o.sales_incl_vat_cents,
      o.flags.join("|"),
      JSON.stringify(o.events),
    ];
    (o.items.length ? o.items : [null]).forEach((i, n) => {
      lines.push(
        [
          o.id,
          o.order_number,
          o.berlin_day,
          ...(n ? once.map(() => null) : once),
          i?.id,
          i?.number,
          i?.name,
          i?.quantity,
          i?.unit_cents,
          i ? i.unit_cents * i.quantity : null,
          i?.vat_percent,
          i ? JSON.stringify(i.extras) : null,
        ]
          .map(cell)
          .join(";"),
      );
    });
  }
  return "\uFEFF" + lines.join("\r\n");
}
