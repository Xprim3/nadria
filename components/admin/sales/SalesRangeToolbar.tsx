"use client";

import type { SalesRangePreset } from "@/lib/admin/sales/date-range";
import { AdminInput } from "@/components/admin/ui/AdminInput";
import { AdminSelect } from "@/components/admin/ui/AdminSelect";

export type SalesRangeToolbarValue = {
  preset: SalesRangePreset;
  customFrom: string;
  customTo: string;
};

export function SalesRangeToolbar({
  value,
  onChange,
}: {
  value: SalesRangeToolbarValue;
  onChange: (next: SalesRangeToolbarValue) => void;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
      <label className="flex min-w-0 flex-1 flex-col gap-1 sm:max-w-[12rem]">
        <span className="text-admin-caption font-medium text-ink-muted">Date range</span>
        <AdminSelect
          value={value.preset}
          onChange={(e) =>
            onChange({
              ...value,
              preset: e.target.value as SalesRangePreset,
            })
          }
        >
          <option value="today">Today</option>
          <option value="last7">Last 7 days</option>
          <option value="last30">Last 30 days</option>
          <option value="custom">Custom</option>
        </AdminSelect>
      </label>
      {value.preset === "custom" ? (
        <>
          <label className="flex min-w-0 flex-1 flex-col gap-1 sm:max-w-[11rem]">
            <span className="text-admin-caption font-medium text-ink-muted">From</span>
            <AdminInput
              type="date"
              value={value.customFrom}
              onChange={(e) => onChange({ ...value, customFrom: e.target.value })}
            />
          </label>
          <label className="flex min-w-0 flex-1 flex-col gap-1 sm:max-w-[11rem]">
            <span className="text-admin-caption font-medium text-ink-muted">To</span>
            <AdminInput
              type="date"
              value={value.customTo}
              onChange={(e) => onChange({ ...value, customTo: e.target.value })}
            />
          </label>
        </>
      ) : null}
    </div>
  );
}

export function buildSalesRangeSearchParams(value: SalesRangeToolbarValue): URLSearchParams {
  const params = new URLSearchParams();
  params.set("range", value.preset);
  if (value.preset === "custom") {
    if (value.customFrom) params.set("from", value.customFrom);
    if (value.customTo) params.set("to", value.customTo);
  }
  return params;
}