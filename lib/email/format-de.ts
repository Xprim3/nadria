import { formatPriceCentsDe } from "@/lib/format";

export { formatPriceCentsDe };

const WEEKDAY_LONG_DE = [
  "Sonntag",
  "Montag",
  "Dienstag",
  "Mittwoch",
  "Donnerstag",
  "Freitag",
  "Samstag",
] as const;

/** German calendar date for emails, e.g. `Samstag, 27.12.2026`. */
export function formatReservationDateDe(ymdRaw: string): string {
  const ymd = ymdRaw.slice(0, 10);
  const [y, m, d] = ymd.split("-").map(Number);
  if (!y || !m || !d) return ymdRaw;
  const noonUtc = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  const weekdayShort = new Intl.DateTimeFormat("en-US", {
    timeZone: "Europe/Berlin",
    weekday: "short",
  }).format(noonUtc);
  const map: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  const idx = map[weekdayShort] ?? noonUtc.getUTCDay();
  const weekday = WEEKDAY_LONG_DE[idx] ?? "";
  const dd = String(d).padStart(2, "0");
  const mm = String(m).padStart(2, "0");
  return `${weekday}, ${dd}.${mm}.${y}`;
}

export function formatReservationTimeDe(timeRaw: string): string {
  return timeRaw.slice(0, 5);
}
