import { netSalesCents } from "./revenue";
import type { SalesDateRange } from "@/lib/admin/sales/date-range";
import { enumerateDayYmdsFromRange } from "@/lib/admin/sales/dashboard-aggregate-days";
import {
  averageTicketCents,
  buildDailySeries,
  buildFulfillmentBuckets,
  orderStatusBucket,
  paymentMethodBucket,
  paymentStatusBucket,
  percentChangeLabel,
  type BreakdownSegment,
} from "@/lib/admin/sales/kpi";
import type { PaymentStatus } from "@/lib/ordering/payment-status";

export type SalesDashboardPayload = {
  range: {
    fromYmd: string;
    toYmd: string;
    prevFromYmd: string;
    prevToYmd: string;
  };
  kpis: {
    orderCount: number;
    orderCountChange: string;
    totalSalesCents: number;
    totalSalesChange: string;
    averageTicketCents: number;
    averageTicketChange: string;
  };
  fulfillment: ReturnType<typeof buildFulfillmentBuckets>;
  fulfillmentPrevious: ReturnType<typeof buildFulfillmentBuckets>;
  dailyCurrent: ReturnType<typeof buildDailySeries>;
  dailyPrevious: ReturnType<typeof buildDailySeries>;
  paymentMethod: BreakdownSegment[];
  paymentStatus: BreakdownSegment[];
  orderStatus: BreakdownSegment[];
};

type RawRow = {
  status: string;
  fulfillment_type: string;
  payment_method: string;
  payment_status: PaymentStatus | null;
  refunded_cents?: number;
  total_cents: number;
  berlin_ymd: string;
};

function revenueEligible(status: string): boolean {
  return status !== "cancelled";
}

function sumRevenue(rows: RawRow[]): number {
  return rows
    .filter((r) => revenueEligible(r.status))
    .reduce((sum, r) => sum + r.total_cents, 0);
}

function buildPaymentMethodSegments(rows: RawRow[]): BreakdownSegment[] {
  const buckets = new Map<string, { count: number; total: number }>();
  const defs = [
    { id: "cash", label: "Cash" },
    { id: "paypal", label: "PayPal / Card" },
    { id: "other", label: "Other" },
  ] as const;
  for (const d of defs) buckets.set(d.id, { count: 0, total: 0 });
  for (const row of rows) {
    const key = paymentMethodBucket(row.payment_method);
    const bucket = buckets.get(key)!;
    bucket.count += 1;
    if (revenueEligible(row.status)) bucket.total += row.total_cents;
  }
  return defs.map((d) => ({
    id: d.id,
    label: d.label,
    count: buckets.get(d.id)!.count,
    totalCents: buckets.get(d.id)!.total,
  }));
}

function buildPaymentStatusSegments(rows: RawRow[]): BreakdownSegment[] {
  const buckets = new Map<string, { count: number; total: number }>();
  const defs = [
    { id: "paid", label: "Paid" },
    { id: "unpaid", label: "Unpaid" },
    { id: "other", label: "Other" },
  ] as const;
  for (const d of defs) buckets.set(d.id, { count: 0, total: 0 });
  for (const row of rows) {
    const key = paymentStatusBucket(row.payment_method, row.payment_status);
    const bucket = buckets.get(key)!;
    bucket.count += 1;
    if (revenueEligible(row.status)) bucket.total += row.total_cents;
  }
  return defs.map((d) => ({
    id: d.id,
    label: d.label,
    count: buckets.get(d.id)!.count,
    totalCents: buckets.get(d.id)!.total,
  }));
}

function buildOrderStatusSegments(rows: RawRow[]): BreakdownSegment[] {
  const buckets = new Map<string, { count: number; total: number }>();
  const defs = [
    { id: "completed", label: "Completed" },
    { id: "open", label: "In progress" },
    { id: "cancelled", label: "Cancelled" },
  ] as const;
  for (const d of defs) buckets.set(d.id, { count: 0, total: 0 });
  for (const row of rows) {
    const key = orderStatusBucket(row.status);
    const bucket = buckets.get(key)!;
    bucket.count += 1;
    if (revenueEligible(row.status)) bucket.total += row.total_cents;
  }
  return defs.map((d) => ({
    id: d.id,
    label: d.label,
    count: buckets.get(d.id)!.count,
    totalCents: buckets.get(d.id)!.total,
  }));
}

export function buildSalesDashboardPayload(input: {
  range: SalesDateRange;
  currentRows: RawRow[];
  previousRows: RawRow[];
}): SalesDashboardPayload {
  const { range } = input;
  const withNetSales = (row: RawRow) => ({ ...row, total_cents: netSalesCents(row) });
  const currentRows = input.currentRows.map(withNetSales);
  const previousRows = input.previousRows.map(withNetSales);

  const currentCount = currentRows.length;
  const previousCount = previousRows.length;
  const currentRevenue = sumRevenue(currentRows);
  const previousRevenue = sumRevenue(previousRows);
  const currentAvg = averageTicketCents(currentRevenue, currentRows.filter(r => r.total_cents > 0).length);
  const previousAvg = averageTicketCents(previousRevenue, previousRows.filter(r => r.total_cents > 0).length);

  const prevDayYmds = enumerateDayYmdsFromRange(range.prevFromYmd, range.prevToYmd);

  return {
    range: {
      fromYmd: range.fromYmd,
      toYmd: range.toYmd,
      prevFromYmd: range.prevFromYmd,
      prevToYmd: range.prevToYmd,
    },
    kpis: {
      orderCount: currentCount,
      orderCountChange: percentChangeLabel(currentCount, previousCount),
      totalSalesCents: currentRevenue,
      totalSalesChange: percentChangeLabel(currentRevenue, previousRevenue),
      averageTicketCents: currentAvg,
      averageTicketChange: percentChangeLabel(currentAvg, previousAvg),
    },
    fulfillment: buildFulfillmentBuckets(currentRows),
    fulfillmentPrevious: buildFulfillmentBuckets(previousRows),
    dailyCurrent: buildDailySeries(range.dayYmds, currentRows),
    dailyPrevious: buildDailySeries(prevDayYmds, previousRows),
    paymentMethod: buildPaymentMethodSegments(currentRows),
    paymentStatus: buildPaymentStatusSegments(currentRows),
    orderStatus: buildOrderStatusSegments(currentRows),
  };
}