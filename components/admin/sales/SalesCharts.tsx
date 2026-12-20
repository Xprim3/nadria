"use client";

import { useId, useMemo, useState } from "react";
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
}: {
  label: string;
  value: string;
  change: string;
}) {
  const changeTone =
    change.startsWith("+") && change !== "+0%"
      ? "text-status-success-text"
      : change.startsWith("-")
        ? "text-status-danger-text"
        : "text-ink-muted";

  return (
    <div className="min-w-0 rounded-card border border-border bg-surface px-4 py-4 sm:px-5 sm:py-5">
      <p className="text-admin-caption font-medium uppercase tracking-wide text-ink-muted">
        {label}
      </p>
      <p className="mt-2 text-2xl font-semibold text-ink admin-tabular sm:text-3xl">{value}</p>
      <p className={`mt-1 text-admin-caption font-medium admin-tabular ${changeTone}`}>
        vs previous period: {change}
      </p>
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
  const size = 160;
  const stroke = 28;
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
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start sm:gap-8">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img">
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
          <p className="text-2xl font-semibold text-ink admin-tabular">{total}</p>
          <p className="text-admin-caption text-ink-muted">Orders</p>
        </div>
      </div>
      <div className="min-w-0 w-full overflow-x-auto">
        <table className="w-full min-w-[280px] border-collapse text-admin-body">
          <thead>
            <tr className="border-b border-border text-admin-caption font-semibold uppercase tracking-wide text-ink-muted">
              <th className="py-2 text-start" scope="col">
                Fulfillment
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
              const prev = previousBuckets.find((p) => p.fulfillment === b.fulfillment);
              const prevOrders = prev?.orderCount ?? 0;
              const change = percentChangeLabel(b.orderCount, prevOrders);
              return (
                <tr key={b.fulfillment} className="border-b border-border last:border-0">
                  <td className="py-2.5">
                    <span className="inline-flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ background: FULFILLMENT_COLORS[b.fulfillment] }}
                        aria-hidden
                      />
                      {b.fulfillment === "delivery" ? "Delivery" : "Pickup"}
                    </span>
                  </td>
                  <td className="py-2.5 text-end admin-tabular">
                    {b.orderCount}
                    <span className="ms-1 text-admin-caption text-ink-muted">({change})</span>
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
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  const { points, prevPoints, maxVal, width, height, pad } = useMemo(() => {
    const w = 560;
    const h = 200;
    const p = 28;
    const values = [
      ...current.map((d) => d[valueKey]),
      ...previous.map((d) => d[valueKey]),
    ];
    const max = Math.max(1, ...values);
    const len = Math.max(current.length, 1);
    const toPoints = (series: typeof current) =>
      series.map((d, i) => {
        const x = p + (i / Math.max(len - 1, 1)) * (w - p * 2);
        const y = h - p - (d[valueKey] / max) * (h - p * 2);
        return { x, y, d };
      });
    return {
      points: toPoints(current),
      prevPoints: toPoints(previous),
      maxVal: max,
      width: w,
      height: h,
      pad: p,
    };
  }, [current, previous, valueKey]);

  const toPath = (pts: { x: number; y: number }[]) =>
    pts.map((pt, i) => `${i === 0 ? "M" : "L"}${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`).join(" ");

  const formatVal = (v: number) =>
    valueKey === "totalCents" ? formatPriceCents(v) : String(v);

  return (
    <div className="min-w-0">
      <p className="mb-3 text-admin-caption font-medium text-ink-muted">{label}</p>
      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full min-w-[280px] max-w-full"
          role="img"
          onMouseLeave={() => setHoverIndex(null)}
        >
          <title>{label}</title>
          {[0, 0.5, 1].map((tick) => {
            const y = height - pad - tick * (height - pad * 2);
            const val = Math.round(maxVal * tick);
            return (
              <g key={tick}>
                <line
                  x1={pad}
                  x2={width - pad}
                  y1={y}
                  y2={y}
                  stroke="var(--color-border)"
                  strokeWidth={1}
                />
                <text
                  x={pad - 6}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-ink-subtle text-[10px]"
                >
                  {formatVal(val)}
                </text>
              </g>
            );
          })}
          <path
            d={toPath(prevPoints)}
            fill="none"
            stroke="var(--admin-accent-soft-strong)"
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
            opacity={0.9}
          />
          <path
            d={toPath(points)}
            fill="none"
            stroke="var(--admin-accent)"
            strokeWidth={2.5}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {points.map((pt, i) => (
            <g key={pt.d.ymd}>
              <circle
                cx={pt.x}
                cy={pt.y}
                r={hoverIndex === i ? 5 : 3}
                fill="var(--admin-accent)"
                onMouseEnter={() => setHoverIndex(i)}
              />
              <text
                x={pt.x}
                y={height - 6}
                textAnchor="middle"
                className="fill-ink-muted text-[9px]"
              >
                {formatBerlinDayShort(pt.d.ymd)}
              </text>
            </g>
          ))}
          <defs>
            <linearGradient id={gradientId} x1="0" x2="1" y1="0" y2="0">
              <stop offset="0%" stopColor="var(--admin-accent-soft-strong)" />
              <stop offset="100%" stopColor="var(--admin-accent)" />
            </linearGradient>
          </defs>
        </svg>
      </div>
      {hoverIndex !== null && points[hoverIndex] ? (
        <p className="mt-2 text-admin-caption text-ink-muted admin-tabular">
          {formatBerlinDayShort(points[hoverIndex].d.ymd)}:{" "}
          {formatVal(points[hoverIndex].d[valueKey])} (current) /{" "}
          {prevPoints[hoverIndex]
            ? formatVal(prevPoints[hoverIndex].d[valueKey])
            : "0"}{" "}
          (previous)
        </p>
      ) : (
        <ul className="mt-3 flex flex-wrap gap-3 text-admin-caption text-ink-muted">
          <li className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-4 bg-admin-accent" aria-hidden />
            Current period
          </li>
          <li className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-4 bg-admin-accent-soft-strong" aria-hidden />
            Previous period
          </li>
        </ul>
      )}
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
      <p className="text-admin-caption font-medium uppercase tracking-wide text-ink-muted">
        {title}
      </p>
      <div
        className="mt-3 flex h-3 w-full overflow-hidden rounded-pill bg-surface-muted"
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
                style={{ background: BREAKDOWN_COLORS[i % BREAKDOWN_COLORS.length] }}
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