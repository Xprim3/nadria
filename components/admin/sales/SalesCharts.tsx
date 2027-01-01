"use client";

import { useId, useState } from "react";
import { formatBerlinDayShort } from "@/lib/admin/sales/date-range";
import { percentChangeLabel } from "@/lib/admin/sales/kpi";
import type { FulfillmentBucket } from "@/lib/admin/sales/kpi";
import { formatPriceCents } from "@/lib/format";

const FULFILLMENT_COLORS = {
  delivery: "var(--admin-accent)",
  pickup: "var(--status-success-text)",
} as const;

export function SalesKpiCard({
  label,
  value,
  change,
  featured = false,
}: {
  label: string;
  value: string;
  change: string;
  featured?: boolean;
}) {
  const changeTone =
    change.startsWith("+") && change !== "+0%"
      ? "text-status-success-text"
      : change.startsWith("-")
        ? "text-status-danger-text"
        : "text-ink-muted";

  return (
    <div
      className={`min-w-0 rounded-2xl border p-4 sm:p-5 ${featured ? "col-span-2 border-admin-accent bg-admin-accent text-white sm:col-span-1" : "border-border bg-surface"}`}
    >
      <p
        className={`text-sm font-medium ${featured ? "text-white/85" : "text-ink-muted"}`}
      >
        {label}
      </p>
      <p className="my-1 break-words text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl">
        {value}
      </p>
      <span
        className={`text-xs font-medium tabular-nums ${featured ? "text-white/90" : changeTone}`}
      >
        {change === "N/A" ? "No prior activity" : change}
      </span>
    </div>
  );
}

export function SalesDonutChart({
  buckets,
  previousBuckets,
}: {
  buckets: FulfillmentBucket[];
  previousBuckets: FulfillmentBucket[];
}) {
  const total = buckets.reduce((s, b) => s + b.orderCount, 0);
  const size = 128;
  const stroke = 17;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;

  let offset = 0;
  const slices =
    total > 0
      ? buckets
          .filter((b) => b.orderCount > 0)
          .map((b) => {
            const fraction = b.orderCount / total;
            const dash = fraction * c;
            const slice = {
              fulfillment: b.fulfillment,
              dash,
              gap: c - dash,
              offset: -offset,
              fraction,
            };
            offset += dash;
            return slice;
          })
      : [];

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row xl:flex-col">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          role="img"
        >
          <title>Orders by fulfillment</title>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="var(--color-border)"
            strokeWidth={stroke}
          />
          {total === 0 ? (
            <circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke="var(--color-border-strong)"
              strokeWidth={stroke}
              strokeDasharray={`${c * 0.25} ${c * 0.75}`}
              transform={`rotate(-90 ${size / 2} ${size / 2})`}
            />
          ) : (
            slices.map((slice) => (
              <circle
                key={slice.fulfillment}
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke={FULFILLMENT_COLORS[slice.fulfillment]}
                strokeWidth={stroke}
                strokeDasharray={`${slice.dash} ${slice.gap}`}
                strokeDashoffset={slice.offset}
                transform={`rotate(-90 ${size / 2} ${size / 2})`}
              />
            ))
          )}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <p className="text-2xl font-semibold text-ink admin-tabular">
            {total}
          </p>
          <p className="text-admin-caption text-ink-muted">Orders</p>
        </div>
      </div>
      <div className="min-w-0 w-full overflow-x-auto">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="border-b border-border text-xs font-medium text-ink-muted">
              <th className="py-2 text-start" scope="col">
                Type
              </th>
              <th className="py-2 text-end admin-tabular" scope="col">
                Orders
              </th>
              <th className="py-2 text-end admin-tabular" scope="col">
                Sales
              </th>
              <th className="py-2 text-end admin-tabular" scope="col">
                Avg. ticket
              </th>
            </tr>
          </thead>
          <tbody>
            {buckets.map((b) => {
              const prev = previousBuckets.find(
                (p) => p.fulfillment === b.fulfillment,
              );
              const prevOrders = prev?.orderCount ?? 0;
              const change = percentChangeLabel(b.orderCount, prevOrders);
              return (
                <tr
                  key={b.fulfillment}
                  className="border-b border-border last:border-0"
                >
                  <td className="py-2.5">
                    <span className="inline-flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{
                          background: FULFILLMENT_COLORS[b.fulfillment],
                        }}
                        aria-hidden
                      />
                      {b.fulfillment === "delivery" ? "Delivery" : "Pickup"}
                    </span>
                  </td>
                  <td className="py-2.5 text-end admin-tabular">
                    {b.orderCount}
                    <span className="block text-[11px] text-ink-muted">
                      ({change})
                    </span>
                  </td>
                  <td className="py-2.5 text-end admin-tabular">
                    {formatPriceCents(b.totalCents)}
                  </td>
                  <td className="py-2.5 text-end admin-tabular">
                    {formatPriceCents(b.averageTicketCents)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function SalesLineChart({
  current,
  previous,
  valueKey,
  label,
}: {
  current: { ymd: string; orderCount: number; totalCents: number }[];
  previous: { ymd: string; orderCount: number; totalCents: number }[];
  valueKey: "orderCount" | "totalCents";
  label: string;
}) {
  const gradientId = useId();
  const [selection, select] = useState<number | null>(null);
  if (!current.length) return null;
  const index = Math.min(selection ?? current.length - 1, current.length - 1);
  const format = (n: number) =>
    valueKey === "totalCents" ? formatPriceCents(n) : String(n);
  const max = Math.max(
    1,
    ...current.map((d) => d[valueKey]),
    ...previous.map((d) => d[valueKey]),
  );
  if (current.length === 1)
    return (
      <div className="space-y-6" aria-label={label}>
        {[current[0], previous[0]].map(
          (day, i) =>
            day && (
              <div key={day.ymd}>
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span>
                    {formatBerlinDayShort(day.ymd)}
                    {i ? " · Prior" : ""}
                  </span>
                  <strong>{format(day[valueKey])}</strong>
                </div>
                <div className="mt-2 h-3 rounded-full bg-stone-100">
                  <div
                    className={`h-full rounded-full ${i ? "bg-stone-400" : "bg-admin-accent"}`}
                    style={{ width: `${(100 * day[valueKey]) / max}%` }}
                  />
                </div>
              </div>
            ),
        )}
      </div>
    );
  const x = (i: number) => 10 + (580 * i) / (current.length - 1);
  const y = (n: number) => 170 - (155 * n) / max;
  const line = (rows: typeof current) =>
    rows.map((d, i) => (i ? "L" : "M") + x(i) + " " + y(d[valueKey])).join(" ");
  const point = current[index];
  const prior = previous[index];
  const ticks = Array.from(
    new Set(
      Array.from({ length: Math.min(4, current.length) }, (_, i) =>
        Math.round((i * (current.length - 1)) / 3),
      ),
    ),
  );
  if (current.length <= 4)
    ticks.splice(0, ticks.length, ...current.map((_, i) => i));
  return (
    <div className="min-w-0">
      <div className="grid grid-cols-2 gap-2 text-sm tabular-nums">
        {[point, prior].map(
          (d, i) =>
            d && (
              <div key={i}>
                <div className="flex items-center gap-2 text-xs text-ink-muted">
                  <span
                    className={`w-4 border-t-2 ${i ? "border-dashed border-stone-400" : "border-admin-accent"}`}
                  />
                  {formatBerlinDayShort(d.ymd)}
                  {i ? " · Prior" : ""}
                </div>
                <p
                  className={`mt-1 text-lg font-semibold tracking-tight ${i ? "text-ink-muted" : "text-ink"}`}
                >
                  {format(d[valueKey])}
                </p>
              </div>
            ),
        )}
      </div>
      <div className="relative my-2 rounded-lg focus-within:ring-2 focus-within:ring-admin-accent">
        <svg
          viewBox="0 0 600 180"
          preserveAspectRatio="none"
          className="h-40 w-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
              <stop stopColor="var(--admin-accent)" stopOpacity=".17" />
              <stop
                offset="100%"
                stopColor="var(--admin-accent)"
                stopOpacity=".01"
              />
            </linearGradient>
          </defs>
          {[15, 67, 119, 170].map((h) => (
            <path
              key={h}
              d={`M10 ${h}H590`}
              stroke="var(--color-border)"
              strokeDasharray="4 4"
            />
          ))}
          <path
            d={line(current) + ` L${x(current.length - 1)} 170 L${x(0)} 170 Z`}
            fill={`url(#${gradientId})`}
          />
          <path
            d={line(previous)}
            stroke="#9e948c"
            strokeWidth="2"
            fill="none"
            strokeDasharray="6 5"
          />
          <path
            d={line(current)}
            stroke="var(--admin-accent)"
            strokeWidth="3"
            strokeLinejoin="round"
            fill="none"
          />
          <path
            d={`M${x(index)} 10V170`}
            stroke="var(--admin-accent)"
            opacity=".3"
          />
        </svg>
        {[prior, point].map(
          (d, i) =>
            d && (
              <span
                key={i}
                style={{
                  left: x(index) / 6 + "%",
                  top: y(d[valueKey]) / 1.8 + "%",
                }}
                className={`absolute size-3 -translate-1/2 rounded-full border-2 border-white ${i ? "bg-admin-accent" : "bg-stone-400"}`}
              />
            ),
        )}
        {current.length > 1 && (
          <input
            type="range"
            min={0}
            max={current.length - 1}
            value={index}
            aria-label={label}
            aria-valuetext={
              formatBerlinDayShort(point.ymd) + " " + format(point[valueKey])
            }
            onChange={(e) => select(Number(e.target.value))}
            className="absolute inset-0 h-full w-full cursor-crosshair opacity-0"
          />
        )}
      </div>
      <div
        className={`flex text-xs text-ink-muted ${ticks.length === 1 ? "justify-center" : "justify-between"}`}
      >
        {ticks.map((i) => (
          <span key={i}>{formatBerlinDayShort(current[i].ymd)}</span>
        ))}
      </div>
    </div>
  );
}

const BREAKDOWN_COLORS = [
  "var(--admin-accent)",
  "var(--status-success-text)",
  "var(--status-warning-text)",
  "var(--status-info-text)",
] as const;

export function SalesStackedBreakdown({
  title,
  segments,
}: {
  title: string;
  segments: { id: string; label: string; count: number }[];
}) {
  const total = segments.reduce((s, seg) => s + seg.count, 0);

  return (
    <div className="min-w-0">
      <p className="text-base font-semibold tracking-tight text-ink">{title}</p>
      <div
        className="mt-3 flex h-2 w-full overflow-hidden rounded-pill bg-surface-muted"
        role="img"
        aria-label={`${title} breakdown`}
      >
        {total === 0 ? (
          <span className="h-full w-full bg-border" />
        ) : (
          segments.map((seg, i) => {
            const widthPct = (seg.count / total) * 100;
            return (
              <span
                key={seg.id}
                className="h-full"
                style={{
                  width: `${widthPct}%`,
                  background: BREAKDOWN_COLORS[i % BREAKDOWN_COLORS.length],
                }}
                title={`${seg.label}: ${seg.count}`}
              />
            );
          })
        )}
      </div>
      <ul className="mt-3 flex flex-col gap-2">
        {segments.map((seg, i) => (
          <li
            key={seg.id}
            className="flex items-center justify-between gap-2 text-admin-body"
          >
            <span className="inline-flex min-w-0 items-center gap-2">
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{
                  background: BREAKDOWN_COLORS[i % BREAKDOWN_COLORS.length],
                }}
                aria-hidden
              />
              <span className="truncate">{seg.label}</span>
            </span>
            <span className="shrink-0 font-medium text-ink admin-tabular">
              {seg.count}
              {total > 0 ? (
                <span className="ms-1 text-admin-caption font-normal text-ink-muted">
                  ({Math.round((seg.count / total) * 100)}%)
                </span>
              ) : null}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
