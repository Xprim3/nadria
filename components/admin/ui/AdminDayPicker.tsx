"use client";
import { addDaysYmd, formatBerlinDayShort } from "@/lib/admin/sales/date-range";
import { AdminButton } from "./AdminButton";
import { IconCalendar, IconChevronRight } from "../icons";
export function AdminDayPicker({
  value,
  today,
  onChange,
}: {
  value: string;
  today: string;
  onChange: (day: string) => void;
}) {
  return (
    <div className="flex w-full gap-1 sm:w-auto">
      <AdminButton
        className="min-h-11 !px-2"
        aria-label="Previous day"
        onClick={() => onChange(addDaysYmd(value, -1))}
      >
        <IconChevronRight className="size-4 rotate-180" />
      </AdminButton>
      <label className="relative flex flex-1 items-center justify-center gap-2 rounded-lg border border-border-strong px-2 text-sm focus-within:ring-2 focus-within:ring-admin-accent">
        <IconCalendar className="size-4" />
        <span className="min-[365px]:max-sm:hidden">
          {formatBerlinDayShort(value)}
        </span>
        <span className="hidden min-[365px]:max-sm:inline">
          {new Date(value + "T12:00:00Z").toLocaleDateString("en-GB", {
            day: "numeric",
            month: "long",
            timeZone: "UTC",
          })}
        </span>
        <input
          type="date"
          aria-label="Choose date"
          value={value}
          onChange={(e) => {
            if (e.target.value) onChange(e.target.value);
          }}
          onClick={(e) => e.currentTarget.showPicker?.()}
          className="absolute inset-0 size-full cursor-pointer opacity-0"
        />
      </label>
      <AdminButton
        className="min-h-11 !px-2"
        aria-label="Next day"
        onClick={() => onChange(addDaysYmd(value, 1))}
      >
        <IconChevronRight className="size-4" />
      </AdminButton>
      <AdminButton onClick={() => onChange(today)} className="min-h-11 !px-2">
        Today
      </AdminButton>
    </div>
  );
}
