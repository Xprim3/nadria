"use client";

import { SalesRecords } from "./SalesRecords";
import { useEffect, useMemo, useState } from "react";
import {
  AdminEmptyState,
  AdminFilterTabs,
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
import { formatBerlinDayLabel } from "@/lib/admin/sales/date-range";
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
  const [fulfillment, setFulfillment] =
    useState<(typeof fulfillmentTabs)[number]["id"]>("all");
  const [metric, setMetric] = useState<"orderCount" | "totalCents">(
    "totalCents",
  );
  const [revision, refresh] = useState(0);
  const [result, setResult] = useState<{
    key: string;
    data?: SalesDashboardPayload;
  }>();

  const queryString = useMemo(() => {
    const params = buildSalesRangeSearchParams(range);
    params.set("fulfillment", fulfillment);
    return params.toString();
  }, [range, fulfillment]);

  const error =
    range.preset !== "custom"
      ? ""
      : !range.customFrom || !range.customTo
        ? "Choose both dates to see sales."
        : range.customFrom > range.customTo
          ? "Choose an end date on or after the start date."
          : "";
  const key = queryString + "#" + revision;
  const loading = !error && result?.key !== key;
  const data = error || loading ? undefined : result?.data;
  useEffect(() => {
    if (error) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(
          `/api/admin/sales/dashboard?${queryString}`,
          { cache: "no-store", signal: controller.signal },
        );
        if (!response.ok) throw Error();
        const json: SalesDashboardPayload = await response.json();
        if (!controller.signal.aborted) setResult({ key, data: json });
      } catch {
        if (!controller.signal.aborted) setResult({ key });
      }
    }, 100);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [key, queryString, error]);
  const period = (a: string, b: string) =>
    a === b
      ? formatBerlinDayLabel(a)
      : formatBerlinDayLabel(a) + " – " + formatBerlinDayLabel(b);
  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Sales dashboard
        </h1>
        <AdminButton
          aria-label="Refresh sales"
          className="!min-h-11"
          disabled={loading || !!error}
          onClick={() => refresh((v) => v + 1)}
        >
          <IconRefresh
            className={`size-5 ${loading ? "motion-safe:animate-spin" : ""}`}
          />
          <span className="hidden sm:inline">Refresh</span>
        </AdminButton>
      </header>
      <div className="flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-border bg-surface p-3 sm:p-4">
        <div className="min-w-0 flex-[1_1_190px]">
          <SalesRangeToolbar value={range} onChange={setRange} />
        </div>
        <AdminFilterTabs
          tabs={[...fulfillmentTabs]}
          activeId={fulfillment}
          onChange={(id) => setFulfillment(id as typeof fulfillment)}
          className="max-sm:!grid max-sm:w-full max-sm:grid-cols-3 [&_button]:!min-h-11 [&_button]:!rounded-xl max-sm:[&_button]:!px-1 max-sm:[&_button]:!text-xs"
        />
      </div>
      {!data ? (
        <p
          role="status"
          className="rounded-xl border border-border bg-surface p-5 text-sm"
        >
          {error ||
            (loading
              ? "Loading sales…"
              : "Sales could not load. Use Refresh to try again.")}
        </p>
      ) : (
        <>
          <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 text-xs text-ink-muted">
            <strong className="text-ink">
              {period(data.range.fromYmd, data.range.toYmd)} · Berlin
            </strong>
            <span>
              Compared with{" "}
              {period(data.range.prevFromYmd, data.range.prevToYmd)}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <SalesKpiCard
              featured
              label="Paid sales incl. VAT"
              value={formatPriceCents(data.kpis.totalSalesCents)}
              change={data.kpis.totalSalesChange}
            />
            <SalesKpiCard
              label="Orders"
              value={String(data.kpis.orderCount)}
              change={data.kpis.orderCountChange}
            />
            <SalesKpiCard
              label="Average ticket"
              value={formatPriceCents(data.kpis.averageTicketCents)}
              change={data.kpis.averageTicketChange}
            />
          </div>
          {data.kpis.orderCount === 0 && (
            <AdminEmptyState
              title="No orders in this period"
              description="Try another date range or fulfillment type."
            />
          )}
          <div className="grid min-w-0 gap-4 xl:grid-cols-[1.55fr_1fr]">
            <AdminSection
              title="Daily trend"
              actions={
                <AdminFilterTabs
                  tabs={[
                    { id: "totalCents", label: "Paid sales" },
                    { id: "orderCount", label: "Orders" },
                  ]}
                  activeId={metric}
                  onChange={(v) => setMetric(v as typeof metric)}
                  className="[&_button]:!rounded-lg [&_button]:!text-xs"
                />
              }
            >
              <SalesLineChart
                key={key}
                current={data.dailyCurrent}
                previous={data.dailyPrevious}
                valueKey={metric}
                label={
                  metric === "totalCents"
                    ? "Paid sales per day"
                    : "Orders per day"
                }
              />
            </AdminSection>
            <AdminSection title="Pickup & delivery">
              <SalesDonutChart
                buckets={data.fulfillment}
                previousBuckets={data.fulfillmentPrevious}
              />
            </AdminSection>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {(
              [
                ["Order status", data.orderStatus],
                ["Payment method", data.paymentMethod],
                ["Payment status", data.paymentStatus],
              ] as const
            ).map(([title, segments]) => (
              <div
                key={title}
                className="rounded-2xl border border-border bg-surface p-4"
              >
                <SalesStackedBreakdown title={title} segments={segments} />
              </div>
            ))}
          </div>
          <p className="text-xs leading-relaxed text-ink-muted">
            Orders include cancellations. Sales include VAT. Paid sales include
            paid orders after refunds and exclude cancellations. Average ticket
            uses orders with positive sales.
          </p>
          <SalesRecords data={data} fulfillment={fulfillment} />
        </>
      )}
    </div>
  );
}
