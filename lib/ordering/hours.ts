import type { OpeningHoursInterval } from "@/lib/format";
import { formatTimeHm, getDbDayOfWeek } from "@/lib/format";
import { getOpenStatus, restaurantTimeZone } from "@/lib/open-status";

export type HoursRow = OpeningHoursInterval & { day_of_week: number };

export function isRestaurantOpenNow(at: Date, hours: HoursRow[]): boolean {
  return getOpenStatus(at, hours).state === "open";
}

function parseMinutes(hm: string | null) {
  const t = formatTimeHm(hm);
  if (!t) return null;
  const [h, m] = t.split(":").map(Number);
  if ([h, m].some((n) => Number.isNaN(n))) return null;
  return h * 60 + m;
}

function intervalsForDay(row: OpeningHoursInterval | undefined) {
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

export function scheduledSlotIsValid(
  requestedFor: Date,
  hours: HoursRow[],
  slotIntervalMinutes: number,
): boolean {
  const tz = restaurantTimeZone;
  const day = getDbDayOfWeek(requestedFor, tz);
  const row = hours.find((h) => h.day_of_week === day);
  const intervals = intervalsForDay(row);
  if (intervals.length === 0) return false;

  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: tz,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(requestedFor);
  const h = Number(parts.find((p) => p.type === "hour")?.value);
  const m = Number(parts.find((p) => p.type === "minute")?.value);
  if (Number.isNaN(h) || Number.isNaN(m)) return false;
  const minutes = h * 60 + m;
  if (m % slotIntervalMinutes !== 0) return false;

  return intervals.some(({ start, end }) => {
    if (end <= start) {
      return minutes >= start || minutes < end;
    }
    return minutes >= start && minutes < end;
  });
}

/** Scheduled orders: same calendar day in the restaurant timezone only. */
export const SCHEDULED_ORDER_HORIZON_DAYS = 1;

function zonedDateKey(at: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(at);
}

export function assertScheduledWithinHorizon(
  at: Date,
  requestedFor: Date,
) {
  if (
    zonedDateKey(at, restaurantTimeZone) !==
    zonedDateKey(requestedFor, restaurantTimeZone)
  ) {
    throw new Error(
      "Abhol- und Lieferzeiten können nur für heute gewählt werden.",
    );
  }
}

export function assertOrderingAllowedNow(input: {
  at: Date;
  hours: HoursRow[];
  allowPreorders: boolean;
  requestedTimeType: "asap" | "scheduled";
  requestedFor: Date | null;
  slotIntervalMinutes: number;
}) {
  const openNow = isRestaurantOpenNow(input.at, input.hours);
  const closedMessage = "Wir nehmen derzeit keine Bestellungen an.";

  if (input.requestedTimeType === "asap") {
    if (!openNow) {
      throw new Error(closedMessage);
    }
    return;
  }

  if (!input.requestedFor) {
    throw new Error("Bitte wähle eine Abhol- oder Lieferzeit.");
  }
  if (input.requestedFor.getTime() <= input.at.getTime()) {
    throw new Error("Der gewählte Zeitpunkt liegt in der Vergangenheit.");
  }
  if (!openNow && !input.allowPreorders) {
    throw new Error(closedMessage);
  }
  assertScheduledWithinHorizon(input.at, input.requestedFor);
  if (
    !scheduledSlotIsValid(
      input.requestedFor,
      input.hours,
      input.slotIntervalMinutes,
    )
  ) {
    throw new Error("Der gewählte Zeitpunkt liegt außerhalb der Öffnungszeiten.");
  }
}