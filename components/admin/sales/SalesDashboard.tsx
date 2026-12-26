"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AdminEmptyState,
  AdminFilterTabs,
  AdminPageHeader,
  AdminSection,
} from "@/components/admin/AdminUi";
import {
  buildSalesRangeSearchParams,
  SalesRangeToolbar,
  type SalesRangeToolbarValue,
} from "@/components/admin/sales/SalesRangeToolbar";
import {
  SalesDonutChart,
  SalesKpiCard,
  SalesLineChart,
  SalesStackedBreakdown,
} from "@/components/admin/sales/SalesCharts";
import { formatSalesRangeLabel } from "@/lib/admin/sales/date-range";
import type { SalesDashboardPayload } from "@/lib/admin/sales/dashboard-aggregate";
import { formatPriceCents } from "@/lib/format";
import { IconRefresh } from "@/components/admin/icons";
import { AdminButton } from "@/components/admin/ui/AdminButton";

const defaultRange: SalesRangeToolbarValue = {
  preset: "last7",
  customFrom: "",
  customTo: "",
};

const fulfillmentTabs = [
  { id: "all", label: "All orders" },
  { id: "delivery", label: "Delivery" },
  { id: "pickup", label: "Pickup" },
] as const;

export function SalesDashboard() {
  const [range, setRange] = useState<SalesRangeToolbarValue>(defaultRange);
  const [fulfillment, setFulfillment] = useState<(typeof fulfillmentTabs)[number]["id"]>("all");
  const [data, setData] = useState<SalesDashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const queryString = useMemo(() => {
    const params = buildSalesRangeSearchParams(range);
    params.set("fulfillment", fulfillment);
    return params.toString();
  }, [range, fulfillment]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/sales/dashboard?${queryString}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const json = (await res.json()) as SalesDashboardPayload;
      setData(json);
    } finally {
      setLoading(false);
    }
  }, [queryString]);

  useEffect(() => {
    const tick = () => void load();
    const boot = window.setTimeout(tick, 0);
    return () => window.clearTimeout(boot);
  }, [load]);

  const rangeSummary =
    data != null
      ? formatSalesRangeLabel({
          preset: range.preset,
          fromYmd: data.range.fromYmd,
          toYmd: data.range.toYmd,
          prevFromYmd: data.range.prevFromYmd,
          prevToYmd: data.range.prevToYmd,
          dayCount: 1,
          dayYmds: [],
        })
      : "";

  const empty = data?.kpis.orderCount === 0;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Sales dashboard"
        description="KPIs and trends from live order data (Europe/Berlin)."
      >
        <AdminButton
          variant="secondary"
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="min-h-[44px] gap-2"
        >
          <IconRefresh className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </AdminButton>
      </AdminPageHeader>

      <div className="space-y-4 rounded-card border border-border bg-surface px-4 py-4 sm:px-5">
        <SalesRangeToolbar value={range} onChange={setRange} />
        {rangeSummary ? (
          <p className="text-admin-caption text-ink-muted">{rangeSummary}</p>
        ) : null}
        <AdminFilterTabs
          tabs={[...fulfillmentTabs]}
          activeId={fulfillment}
          onChange={(id) => setFulfillment(id as typeof fulfillment)}
        />
      </div>

      {data ? (
        <div className="grid gap-4 lg:grid-cols-3">
          <SalesKpiCard
            label="Quantity of orders"
            value={String(data.kpis.orderCount)}
            change={data.kpis.orderCountChange}
          />
          <SalesKpiCard
            label="Total sales"
            value={formatPriceCents(data.kpis.totalSalesCents)}
            change={data.kpis.totalSalesChange}
          />
          <SalesKpiCard
            label="Average ticket"
            value={formatPriceCents(data.kpis.averageTicketCents)}
            change={data.kpis.averageTicketChange}
          />
        </div>
      ) : (
        <p className="text-admin-body text-ink-muted">{loading ? "Loading…" : "No data"}</p>
      )}

      {empty && data ? (
        <AdminEmptyState
          title="No orders in this period"
          description="Charts stay at zero until orders match your filters."
        />
      ) : null}

      {data ? (
        <>
          <AdminSection title="Order analysis" description="By fulfillment type">
            <SalesDonutChart
              buckets={data.fulfillment}
              previousBuckets={data.fulfillmentPrevious}
            />
          </AdminSection>

          <AdminSection title="Order progress" description="Daily orders vs previous period">
            <SalesLineChart
              current={data.dailyCurrent}
              previous={data.dailyPrevious}
              valueKey="orderCount"
              label="Orders per day"
            />
          </AdminSection>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <div className="rounded-card border border-border bg-surface px-4 py-4 sm:px-5 sm:py-5">
              <SalesStackedBreakdown title="By payment method" segments={data.paymentMethod} />
            </div>
            <div className="rounded-card border border-border bg-surface px-4 py-4 sm:px-5 sm:py-5">
              <SalesStackedBreakdown title="By payment status" segments={data.paymentStatus} />
            </div>
            <div className="rounded-card border border-border bg-surface px-4 py-4 sm:px-5 sm:py-5 md:col-span-2 xl:col-span-1">
              <SalesStackedBreakdown title="By order status" segments={data.orderStatus} />
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}