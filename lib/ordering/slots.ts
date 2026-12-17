import { getDbDayOfWeek } from "@/lib/format";
import type { HoursRow } from "@/lib/ordering/hours";
import { restaurantTimeZone } from "@/lib/open-status";
import {
  SCHEDULED_ORDER_HORIZON_DAYS,
  scheduledSlotIsValid,
} from "@/lib/ordering/hours";

export type TimeSlotOption = {
  iso: string;
  label: string;
};

function zonedParts(at: Date) {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: restaurantTimeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const parts = fmt.formatToParts(at);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return {
    y: get("year"),
    mo: get("month"),
    d: get("day"),
    h: Number(get("hour")),
    mi: Number(get("minute")),
  };
}

function dateFromZoned(
  y: string,
  mo: string,
  d: string,
  hour: number,
  minute: number,
) {
  const guess = new Date(
    `${y}-${mo}-${d}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00`,
  );
  const check = zonedParts(guess);
  if (
    check.y === y &&
    check.mo === mo &&
    check.d === d &&
    check.h === hour &&
    check.mi === minute
  ) {
    return guess;
  }
  const utc = Date.UTC(
    Number(y),
    Number(mo) - 1,
    Number(d),
    hour,
    minute,
  );
  let result = new Date(utc);
  for (let i = 0; i < 4; i += 1) {
    const p = zonedParts(result);
    const deltaMin =
      (hour - p.h) * 60 +
      (minute - p.mi) +
      (Number(d) - Number(p.d)) * 24 * 60;
    if (deltaMin === 0) return result;
    result = new Date(result.getTime() + deltaMin * 60_000);
  }
  return result;
}

export function generateTimeSlots(input: {
  now: Date;
  hours: HoursRow[];
  slotIntervalMinutes: number;
  daysAhead?: number;
  leadMinutes?: number;
}): TimeSlotOption[] {
  const daysAhead = input.daysAhead ?? SCHEDULED_ORDER_HORIZON_DAYS;
  const leadMinutes = input.leadMinutes ?? 30;
  const slots: TimeSlotOption[] = [];
  const seen = new Set<string>();

  const baseDay = new Date(input.now);

  for (let offset = 0; offset < daysAhead; offset += 1) {
    const dayDate = new Date(baseDay.getTime() + offset * 86_400_000);
    const dp = zonedParts(dayDate);
    const dayIndex = getDbDayOfWeek(dayDate, restaurantTimeZone);
    const row = input.hours.find((h) => h.day_of_week === dayIndex);
    if (!row || row.is_closed) continue;

    for (let minute = 0; minute < 24 * 60; minute += input.slotIntervalMinutes) {
      const hour = Math.floor(minute / 60);
      const mi = minute % 60;
      const candidate = dateFromZoned(dp.y, dp.mo, dp.d, hour, mi);
      if (candidate.getTime() < input.now.getTime() + leadMinutes * 60_000) {
        continue;
      }
      if (
        !scheduledSlotIsValid(
          candidate,
          input.hours,
          input.slotIntervalMinutes,
        )
      ) {
        continue;
      }
      const iso = candidate.toISOString();
      if (seen.has(iso)) continue;
      seen.add(iso);
      const label = new Intl.DateTimeFormat("de-DE", {
        timeZone: restaurantTimeZone,
        weekday: "short",
        day: "2-digit",
        month: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      }).format(candidate);
      slots.push({ iso, label });
      if (slots.length >= 48) return slots;
    }
  }

  return slots;
}