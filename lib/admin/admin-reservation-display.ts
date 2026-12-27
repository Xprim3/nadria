import { formatBerlinDayLabel, SALES_BERLIN_TZ } from "@/lib/admin/sales/date-range";

/** Normalize Postgres `date` or ISO midnight strings to `YYYY-MM-DD`. */
export function normalizeReservationDateYmd(value: string): string {
  const ymd = value.slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(ymd)) {
    return ymd;
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }
  const y = parsed.getUTCFullYear();
  const m = String(parsed.getUTCMonth() + 1).padStart(2, "0");
  const d = String(parsed.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatAdminReservationTime(time: string): string {
  return time.slice(0, 5);
}

/** Primary admin label for when the table is booked (Berlin calendar date). */
export function formatAdminReservationWhen(dateValue: string, timeValue: string): string {
  const ymd = normalizeReservationDateYmd(dateValue);
  const [y, m, d] = ymd.split("-").map(Number);
  const noonUtc = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  const weekday = noonUtc.toLocaleDateString("en-GB", {
    timeZone: SALES_BERLIN_TZ,
    weekday: "short",
  });
  const dateLabel = formatBerlinDayLabel(ymd);
  const time = formatAdminReservationTime(timeValue);
  return `${weekday}, ${dateLabel} at ${time}`;
}