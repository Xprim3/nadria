/** Net sales attributed to the original order date. Keep gross totals for receipts. */
export function netSalesCents(row: {
  status: string;
  payment_status: string | null;
  total_cents: number;
  refunded_cents?: number;
}): number {
  if (row.status === "cancelled") return 0;
  if (row.payment_status === "paid") return row.total_cents;
  if (row.payment_status !== "partially_refunded" || row.refunded_cents == null) return 0;
  return Math.max(0, row.total_cents - Math.max(0, row.refunded_cents));
}
