export function percentChangeLabel(current: number, previous: number): string {
  if (previous === 0) {
    if (current === 0) return "0%";
    return "N/A";
  }
  const pct = ((current - previous) / previous) * 100;
  const rounded = Math.round(pct * 10) / 10;
  const sign = rounded > 0 ? "+" : "";
  return `${sign}${rounded}%`;
}

export function averageTicketCents(totalCents: number, orderCount: number): number {
  if (orderCount <= 0) return 0;
  return Math.round(totalCents / orderCount);
}

export type FulfillmentBucket = {
  fulfillment: "delivery" | "pickup";
  orderCount: number;
  totalCents: number;
  averageTicketCents: number;
};

export function buildFulfillmentBuckets(
  rows: { fulfillment_type: string; total_cents: number }[],
): FulfillmentBucket[] {
  const map = new Map<"delivery" | "pickup", { count: number; paidCount: number; total: number }>();
  map.set("delivery", { count: 0, paidCount: 0, total: 0 });
  map.set("pickup", { count: 0, paidCount: 0, total: 0 });

  for (const row of rows) {
    const key = row.fulfillment_type === "pickup" ? "pickup" : "delivery";
    const bucket = map.get(key)!;
    bucket.count += 1;
    if (row.total_cents > 0) bucket.paidCount += 1;
    bucket.total += Number(row.total_cents);
  }

  return (["delivery", "pickup"] as const).map((fulfillment) => {
    const bucket = map.get(fulfillment)!;
    return {
      fulfillment,
      orderCount: bucket.count,
      totalCents: bucket.total,
      averageTicketCents: averageTicketCents(bucket.total, bucket.paidCount),
    };
  });
}

export type DailySeriesPoint = {
  ymd: string;
  orderCount: number;
  totalCents: number;
};

export function buildDailySeries(
  dayYmds: string[],
  rows: { berlin_ymd: string; total_cents: number }[],
): DailySeriesPoint[] {
  const countByDay = new Map<string, { orders: number; total: number }>();
  for (const ymd of dayYmds) {
    countByDay.set(ymd, { orders: 0, total: 0 });
  }
  for (const row of rows) {
    const bucket = countByDay.get(row.berlin_ymd);
    if (!bucket) continue;
    bucket.orders += 1;
    bucket.total += Number(row.total_cents);
  }
  return dayYmds.map((ymd) => {
    const bucket = countByDay.get(ymd)!;
    return { ymd, orderCount: bucket.orders, totalCents: bucket.total };
  });
}

export type BreakdownSegment = {
  id: string;
  label: string;
  count: number;
  totalCents: number;
};

export function paymentMethodBucket(method: string): "cash" | "paypal" | "other" {
  if (method === "cash") return "cash";
  if (method === "paypal") return "paypal";
  return "other";
}

export function paymentStatusBucket(
  method: string,
  status: string | null | undefined,
): "paid" | "unpaid" | "other" {
  const s = status ?? "unpaid";
  if (s === "paid") return "paid";
  if (method === "cash" && (s === "unpaid" || !status)) return "unpaid";
  if (s === "unpaid" || s === "pending") return "unpaid";
  return "other";
}

export function orderStatusBucket(status: string): "completed" | "cancelled" | "open" {
  if (status === "completed") return "completed";
  if (status === "cancelled") return "cancelled";
  return "open";
}