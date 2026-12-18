import type { HoursRow } from "@/lib/ordering/hours";
import { scheduledSlotIsValid } from "@/lib/ordering/hours";
import { restaurantTimeZone } from "@/lib/open-status";
import { ReservationValidationError } from "@/lib/reservations/errors";
import {
  RESERVATION_HORIZON_DAYS,
  dayHasOpenHours,
} from "@/lib/reservations/reservation-slots";
import type { CreateReservationInput } from "@/lib/reservations/types";
import { getDbDayOfWeek } from "@/lib/format";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

function zonedDateKey(at: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: restaurantTimeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(at);
}

function addDaysFromKey(startYmd: string, days: number): string {
  const [y, mo, d] = startYmd.split("-").map(Number);
  const utc = Date.UTC(y, mo - 1, d + days);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: restaurantTimeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(utc));
}

function normalizePhone(raw: string) {
  return raw.replace(/[\s()-]/g, "").trim();
}

function reservationDateTime(dateYmd: string, timeHm: string): Date {
  return new Date(`${dateYmd}T${timeHm}:00`);
}

export function validateCreateReservationInput(input: {
  body: CreateReservationInput;
  hours: HoursRow[];
  slotIntervalMinutes: number;
  now: Date;
}) {
  const { body, hours, slotIntervalMinutes, now } = input;
  const date = body.reservationDate?.trim();
  const time = body.reservationTime?.trim();

  if (!date || !DATE_RE.test(date)) {
    throw new ReservationValidationError(
      "date",
      "Bitte wähle ein gültiges Datum.",
    );
  }
  if (!time || !TIME_RE.test(time)) {
    throw new ReservationValidationError(
      "time",
      "Bitte wähle eine gültige Uhrzeit.",
    );
  }

  const today = zonedDateKey(now);
  const maxDate = addDaysFromKey(today, RESERVATION_HORIZON_DAYS);
  if (date < today || date > maxDate) {
    throw new ReservationValidationError(
      "date",
      "Das Datum liegt außerhalb des Buchungszeitraums.",
    );
  }

  const probe = new Date(`${date}T12:00:00`);
  const dow = getDbDayOfWeek(probe, restaurantTimeZone);
  if (!dayHasOpenHours(hours, dow)) {
    throw new ReservationValidationError(
      "date",
      "An diesem Tag ist das Restaurant geschlossen.",
    );
  }

  const at = reservationDateTime(date, time);
  if (!scheduledSlotIsValid(at, hours, slotIntervalMinutes)) {
    throw new ReservationValidationError(
      "time",
      "Diese Uhrzeit liegt außerhalb der Öffnungszeiten.",
    );
  }

  if (date === today) {
    const nowParts = new Intl.DateTimeFormat("en-GB", {
      timeZone: restaurantTimeZone,
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(now);
    const h = Number(nowParts.find((p) => p.type === "hour")?.value);
    const m = Number(nowParts.find((p) => p.type === "minute")?.value);
    const [th, tm] = time.split(":").map(Number);
    if (th * 60 + tm <= h * 60 + m) {
      throw new ReservationValidationError(
        "time",
        "Diese Uhrzeit liegt in der Vergangenheit.",
      );
    }
  }

  const partySize = Number(body.partySize);
  if (!Number.isInteger(partySize) || partySize < 1 || partySize > 20) {
    throw new ReservationValidationError(
      "party_size",
      "Bitte wähle zwischen 1 und 20 Personen.",
    );
  }

  const name = body.customerName?.trim();
  const phone = normalizePhone(body.customerPhone ?? "");
  if (!name || name.length < 2) {
    throw new ReservationValidationError(
      "customer",
      "Bitte gib deinen Namen an.",
    );
  }
  if (!phone || phone.length < 6) {
    throw new ReservationValidationError(
      "customer",
      "Bitte gib eine Telefonnummer an.",
    );
  }

  const email = body.customerEmail?.trim() ?? "";
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new ReservationValidationError(
      "email",
      "Bitte gib eine gültige E-Mail-Adresse an.",
    );
  }

  return {
    reservationDate: date,
    reservationTime: time,
    partySize,
    customerName: name,
    customerPhone: phone,
    customerEmail: email || null,
    notes: body.notes?.trim() || null,
  };
}