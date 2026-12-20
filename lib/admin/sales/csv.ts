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
  total_cents: number;
};

function csvEscape(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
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
    ].join(",");
  });

  return [header, ...lines].join("\n");
}

export function salesCsvFilename(fromYmd: string, toYmd: string): string {
  const slug =
    fromYmd === toYmd ? fromYmd : `${fromYmd}_to_${toYmd}`;
  return `sales-orders-${slug}.csv`;
}