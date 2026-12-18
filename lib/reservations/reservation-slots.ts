import { formatTimeHm, getDbDayOfWeek } from "@/lib/format";
import type { HoursRow } from "@/lib/ordering/hours";
import { scheduledSlotIsValid } from "@/lib/ordering/hours";
import { restaurantTimeZone } from "@/lib/open-status";

export const RESERVATION_HORIZON_DAYS = 30;

export type ReservationDateOption = {
  value: string;
  label: string;
};

export type ReservationTimeOption = {
  value: string;
  label: string;
};

function parseMinutes(hm: string | null) {
  const t = formatTimeHm(hm);
  if (!t) return null;
  const [h, m] = t.split(":").map(Number);
  if ([h, m].some((n) => Number.isNaN(n))) return null;
  return h * 60 + m;
}

function intervalsForDay(row: HoursRow | undefined) {
  if (!row || row.is_closed) return [] as { start: number; end: number }[];
  const pairs: { start: number; end: number }[] = [];
  const a = parseMinutes(row.open_time);
  const b = parseMinutes(row.close_time);
  if (a !== null && b !== null) pairs.push({ start: a, end: b });
  const c = parseMinutes(row.second_open_time);
  const d = parseMinutes(row.second_close_time);
  if (c !== null && d !== null) pairs.push({ start: c, end: d });
  return pairs;
}

export function dayHasOpenHours(hours: HoursRow[], dayOfWeek: number): boolean {
  const row = hours.find((h) => h.day_of_week === dayOfWeek);
  return intervalsForDay(row).length > 0;
}

function zonedTodayParts(now: Date) {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: restaurantTimeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const parts = fmt.formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return {
    y: get("year"),
    mo: get("month"),
    d: get("day"),
    minutes: Number(get("hour")) * 60 + Number(get("minute")),
  };
}

function addDaysYmd(y: string, mo: string, d: string, add: number): string {
  const utc = Date.UTC(Number(y), Number(mo) - 1, Number(d) + add);
  const dt = new Date(utc);
  const f = new Intl.DateTimeFormat("en-CA", {
    timeZone: restaurantTimeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return f.format(dt);
}

export function listReservationDateOptions(
  hours: HoursRow[],
  now: Date,
  maxDays = RESERVATION_HORIZON_DAYS,
): ReservationDateOption[] {
  const { y, mo, d } = zonedTodayParts(now);
  const options: ReservationDateOption[] = [];
  for (let offset = 0; offset <= maxDays; offset += 1) {
    const ymd = addDaysYmd(y, mo, d, offset);
    const probe = new Date(`${ymd}T12:00:00`);
    const dow = getDbDayOfWeek(probe, restaurantTimeZone);
    if (!dayHasOpenHours(hours, dow)) continue;
    const label = new Intl.DateTimeFormat("de-DE", {
      timeZone: restaurantTimeZone,
      weekday: "short",
      day: "numeric",
      month: "short",
    }).format(probe);
    options.push({ value: ymd, label });
  }
  return options;
}

function dateTimeInZone(ymd: string, hour: number, minute: number): Date {
  const guess = new Date(
    `${ymd}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00`,
  );
  return guess;
}

export function generateReservationTimeSlots(input: {
  dateYmd: string;
  now: Date;
  hours: HoursRow[];
  intervalMinutes: number;
}): ReservationTimeOption[] {
  const probe = new Date(`${input.dateYmd}T12:00:00`);
  const dow = getDbDayOfWeek(probe, restaurantTimeZone);
  const row = input.hours.find((h) => h.day_of_week === dow);
  const intervals = intervalsForDay(row);
  if (intervals.length === 0) return [];

  const todayYmd = zonedTodayParts(input.now);
  const isToday = input.dateYmd === `${todayYmd.y}-${todayYmd.mo}-${todayYmd.d}`;
  const minMinutes = isToday ? todayYmd.minutes : 0;

  const slots: ReservationTimeOption[] = [];
  const seen = new Set<string>();

  for (const interval of intervals) {
    const { start, end } = interval;
    if (end <= start) continue;
    for (let m = start; m < end; m += input.intervalMinutes) {
      if (isToday && m <= minMinutes) continue;
      const hh = Math.floor(m / 60);
      const mm = m % 60;
      const value = `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
      if (seen.has(value)) continue;
      const at = dateTimeInZone(input.dateYmd, hh, mm);
      if (!scheduledSlotIsValid(at, input.hours, input.intervalMinutes)) {
        continue;
      }
      seen.add(value);
      slots.push({ value, label: `${value} Uhr` });
    }
  }

  return slots.sort((a, b) => a.value.localeCompare(b.value));
}