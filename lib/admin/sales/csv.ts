import { netSalesCents } from "./revenue";
import { formatOrderPlacedBerlin } from "@/lib/admin/order-time";
import { adminPaymentBadgeLabel } from "@/lib/ordering/payment-labels";
import { adminStatusLabel } from "@/lib/ordering/status";
import type { OrderStatus } from "@/lib/ordering/types";

export type SalesCsvOrderRow = {
  order_number: string;
  status: string;
  fulfillment_type: string;
  created_at: string;
  customer_name: string;
  customer_phone: string;
  payment_method: string;
  payment_status: string | null;
  refunded_cents?: number;
  total_cents: number;
};

const CSV_FORMULA_PREFIX = /^[\t\r]/;
const CSV_FORMULA_TRIGGER = /^[=+\-@]/;
const CSV_FORMULA_AFTER_SPACE = /^\s+[=+\-@]/;

/** Prefix values that spreadsheets may interpret as formulas. */
export function neutralizeCsvCellValue(value: string): string {
  if (value.length === 0) return value;
  if (
    CSV_FORMULA_PREFIX.test(value) ||
    CSV_FORMULA_TRIGGER.test(value) ||
    CSV_FORMULA_AFTER_SPACE.test(value)
  ) {
    return `'${value}`;
  }
  return value;
}

function csvEscape(value: string): string {
  const safe = neutralizeCsvCellValue(value);
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

function centsToCsv(cents: number): string {
  return (cents / 100).toFixed(2);
}

export function salesOrdersToCsv(rows: SalesCsvOrderRow[]): string {
  const header = [
    "Order number",
    "Status",
    "Fulfillment",
    "Created (Berlin)",
    "Customer",
    "Phone",
    "Payment",
    "Total (EUR)",
    "Net sales (EUR)",
  ].join(",");

  const lines = rows.map((row) => {
    const status = adminStatusLabel(row.status as OrderStatus);
    const fulfillment = row.fulfillment_type === "pickup" ? "Pickup" : "Delivery";
    const payment = adminPaymentBadgeLabel({
      payment_method: row.payment_method,
      payment_status: row.payment_status,
    });
    return [
      csvEscape(row.order_number),
      csvEscape(status),
      csvEscape(fulfillment),
      csvEscape(formatOrderPlacedBerlin(row.created_at)),
      csvEscape(row.customer_name),
      csvEscape(row.customer_phone),
      csvEscape(payment),
      csvEscape(centsToCsv(row.total_cents)),
      csvEscape(centsToCsv(netSalesCents(row))),
    ].join(",");
  });

  return [header, ...lines].join("\n");
}

export function salesCsvFilename(fromYmd: string, toYmd: string): string {
  const slug =
    fromYmd === toYmd ? fromYmd : `${fromYmd}_to_${toYmd}`;
  return `sales-orders-${slug}.csv`;
}