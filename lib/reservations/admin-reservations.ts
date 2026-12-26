import { restaurantTimeZone } from "@/lib/open-status";
import type { ReservationStatus } from "@/lib/reservations/types";

export type AdminReservationRow = {
  id: string;
  reservation_number: string;
  status: ReservationStatus;
  reservation_date: string;
  reservation_time: string;
  party_size: number;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  notes: string | null;
  admin_note: string | null;
  created_at: string;
  updated_at: string;
};

export function reservationStatusLabel(status: ReservationStatus): string {
  switch (status) {
    case "pending":
      return "Pending";
    case "confirmed":
      return "Confirmed";
    case "declined":
      return "Declined";
    case "cancelled":
      return "Cancelled";
    case "completed":
      return "Completed";
    default: {
      const _exhaustive: never = status;
      return _exhaustive;
    }
  }
}

export type ReservationViewId =
  | "today"
  | "tomorrow"
  | "upcoming"
  | "pending"
  | "past"
  | "all";

export type ReservationShift = "lunch" | "dinner";

export type ReservationStats = {
  pendingCount: number;
  todayConfirmedTables: number;
  todayConfirmedGuests: number;
  todayLunchGuests: number;
  todayDinnerGuests: number;
  todayPendingCount: number;
  tomorrowConfirmedTables: number;
  tomorrowConfirmedGuests: number;
  tomorrowPendingCount: number;
  nextArrival: AdminReservationRow | null;
};

export type ReservationDayGroup = {
  dateYmd: string;
  dayLabel: string;
  totalCount: number;
  confirmedTables: number;
  confirmedGuests: number;
  pendingCount: number;
  lunch: AdminReservationRow[];
  dinner: AdminReservationRow[];
};

const YMD_PREFIX_RE = /^(\d{4}-\d{2}-\d{2})/;
const YMD_EXACT_RE = /^\d{4}-\d{2}-\d{2}$/;

function formatDateInTimeZoneYmd(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/** Normalizes a DB `date` string or ISO timestamp to `YYYY-MM-DD`. */
export function normalizeReservationDateYmd(raw: string): string {
  const trimmed = raw.trim();
  const match = YMD_PREFIX_RE.exec(trimmed);
  if (match) return match[1];
  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    return formatDateInTimeZoneYmd(parsed, restaurantTimeZone);
  }
  return raw;
}

/** Formats a DB `time` string (`HH:MM:SS` or `HH:MM`) to `HH:MM`. */
export function formatReservationTimeHm(raw: string): string {
  return raw.trim().slice(0, 5);
}

export function berlinTodayYmd(now: Date = new Date()): string {
  return formatDateInTimeZoneYmd(now, restaurantTimeZone);
}

export function addDaysYmd(ymd: string, days: number): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const utcNoon = new Date(Date.UTC(y, m - 1, d + days, 12, 0, 0));
  return formatDateInTimeZoneYmd(utcNoon, "UTC");
}

export function berlinCurrentTimeHm(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: restaurantTimeZone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(now);
  const hour = parts.find((p) => p.type === "hour")?.value ?? "00";
  const minute = parts.find((p) => p.type === "minute")?.value ?? "00";
  const normalizedHour = hour === "24" ? "00" : hour;
  return `${normalizedHour}:${minute}`;
}

export function formatReservationDayLabel(
  ymd: string,
  todayYmd: string,
): string {
  const normalized = normalizeReservationDateYmd(ymd);
  if (!YMD_EXACT_RE.test(normalized)) return ymd;

  const [y, m, d] = normalized.split("-").map(Number);
  const [todayYear] = todayYmd.split("-").map(Number);
  const utcNoon = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
    ...(y !== todayYear ? { year: "numeric" } : {}),
  }).formatToParts(utcNoon);
  const weekday = parts.find((p) => p.type === "weekday")?.value ?? "";
  const day = parts.find((p) => p.type === "day")?.value ?? "";
  const month = parts.find((p) => p.type === "month")?.value ?? "";
  const year = parts.find((p) => p.type === "year")?.value ?? "";
  const formatted = `${weekday}, ${day} ${month}${year ? ` ${year}` : ""}`;

  if (normalized === todayYmd) return `Today · ${formatted}`;
  if (normalized === addDaysYmd(todayYmd, 1)) return `Tomorrow · ${formatted}`;
  if (normalized === addDaysYmd(todayYmd, -1)) return `Yesterday · ${formatted}`;
  return formatted;
}

export function formatReservationDateDe(ymd: string): string {
  const normalized = normalizeReservationDateYmd(ymd);
  if (!YMD_EXACT_RE.test(normalized)) return ymd;

  const [y, m, d] = normalized.split("-").map(Number);
  const utcNoon = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return new Intl.DateTimeFormat("de-DE", {
    timeZone: "UTC",
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(utcNoon);
}

export function reservationShift(timeHm: string): ReservationShift {
  const hour = Number.parseInt(formatReservationTimeHm(timeHm).slice(0, 2), 10);
  if (Number.isFinite(hour) && hour < 16) return "lunch";
  return "dinner";
}

function compareByTimeAsc(a: AdminReservationRow, b: AdminReservationRow): number {
  const timeCmp = formatReservationTimeHm(a.reservation_time).localeCompare(
    formatReservationTimeHm(b.reservation_time),
  );
  if (timeCmp !== 0) return timeCmp;
  return a.customer_name.localeCompare(b.customer_name);
}

function compareByDateAscTimeAsc(
  a: AdminReservationRow,
  b: AdminReservationRow,
): number {
  const dateCmp = normalizeReservationDateYmd(a.reservation_date).localeCompare(
    normalizeReservationDateYmd(b.reservation_date),
  );
  if (dateCmp !== 0) return dateCmp;
  return compareByTimeAsc(a, b);
}

function compareByDateDescTimeDesc(
  a: AdminReservationRow,
  b: AdminReservationRow,
): number {
  const dateCmp = normalizeReservationDateYmd(b.reservation_date).localeCompare(
    normalizeReservationDateYmd(a.reservation_date),
  );
  if (dateCmp !== 0) return dateCmp;
  const timeCmp = formatReservationTimeHm(b.reservation_time).localeCompare(
    formatReservationTimeHm(a.reservation_time),
  );
  if (timeCmp !== 0) return timeCmp;
  return a.customer_name.localeCompare(b.customer_name);
}

export function computeReservationStats(
  rows: AdminReservationRow[],
  now: Date = new Date(),
): ReservationStats {
  const todayYmd = berlinTodayYmd(now);
  const tomorrowYmd = addDaysYmd(todayYmd, 1);
  const currentHm = berlinCurrentTimeHm(now);

  let pendingCount = 0;
  let todayConfirmedTables = 0;
  let todayConfirmedGuests = 0;
  let todayLunchGuests = 0;
  let todayDinnerGuests = 0;
  let todayPendingCount = 0;
  let tomorrowConfirmedTables = 0;
  let tomorrowConfirmedGuests = 0;
  let tomorrowPendingCount = 0;

  const todayConfirmedUpcoming: AdminReservationRow[] = [];
  const todayPendingUpcoming: AdminReservationRow[] = [];

  for (const row of rows) {
    const dateYmd = normalizeReservationDateYmd(row.reservation_date);
    const timeHm = formatReservationTimeHm(row.reservation_time);
    const guests = Number(row.party_size) || 0;

    if (row.status === "pending") {
      pendingCount += 1;
    }

    if (dateYmd === todayYmd) {
      if (row.status === "confirmed") {
        todayConfirmedTables += 1;
        todayConfirmedGuests += guests;
        if (reservationShift(timeHm) === "lunch") {
          todayLunchGuests += guests;
        } else {
          todayDinnerGuests += guests;
        }
        if (timeHm >= currentHm) {
          todayConfirmedUpcoming.push(row);
        }
      } else if (row.status === "pending") {
        todayPendingCount += 1;
        if (timeHm >= currentHm) {
          todayPendingUpcoming.push(row);
        }
      }
    } else if (dateYmd === tomorrowYmd) {
      if (row.status === "confirmed") {
        tomorrowConfirmedTables += 1;
        tomorrowConfirmedGuests += guests;
      } else if (row.status === "pending") {
        tomorrowPendingCount += 1;
      }
    }
  }

  todayConfirmedUpcoming.sort(compareByTimeAsc);
  todayPendingUpcoming.sort(compareByTimeAsc);
  const nextArrival =
    todayConfirmedUpcoming[0] ?? todayPendingUpcoming[0] ?? null;

  return {
    pendingCount,
    todayConfirmedTables,
    todayConfirmedGuests,
    todayLunchGuests,
    todayDinnerGuests,
    todayPendingCount,
    tomorrowConfirmedTables,
    tomorrowConfirmedGuests,
    tomorrowPendingCount,
    nextArrival,
  };
}

function matchesSearch(row: AdminReservationRow, needle: string): boolean {
  if (!needle) return true;
  const hay = [
    row.customer_name,
    row.customer_phone,
    row.customer_email ?? "",
    row.reservation_number,
    row.notes ?? "",
    row.admin_note ?? "",
  ]
    .join(" ")
    .toLowerCase();
  return hay.includes(needle);
}

export function filterAndGroupReservations(
  rows: AdminReservationRow[],
  options: {
    view: ReservationViewId;
    selectedDate?: string | null;
    search?: string;
    now?: Date;
  },
): ReservationDayGroup[] {
  const now = options.now ?? new Date();
  const todayYmd = berlinTodayYmd(now);
  const tomorrowYmd = addDaysYmd(todayYmd, 1);
  const needle = (options.search ?? "").trim().toLowerCase();
  const selectedDate = options.selectedDate?.trim() || null;
  const useSelectedDate =
    selectedDate !== null && YMD_EXACT_RE.test(selectedDate);

  const filtered = rows.filter((row) => {
    if (!matchesSearch(row, needle)) return false;
    const dateYmd = normalizeReservationDateYmd(row.reservation_date);

    if (useSelectedDate) {
      return dateYmd === selectedDate;
    }

    switch (options.view) {
      case "today":
        return dateYmd === todayYmd;
      case "tomorrow":
        return dateYmd === tomorrowYmd;
      case "upcoming":
        return (
          dateYmd >= todayYmd &&
          (row.status === "pending" || row.status === "confirmed")
        );
      case "pending":
        return row.status === "pending";
      case "past":
        return (
          dateYmd < todayYmd ||
          row.status === "completed" ||
          row.status === "declined" ||
          row.status === "cancelled"
        );
      case "all":
        return true;
      default: {
        const _exhaustive: never = options.view;
        return _exhaustive;
      }
    }
  });

  if (useSelectedDate) {
    filtered.sort(compareByTimeAsc);
  } else if (options.view === "past") {
    filtered.sort(compareByDateDescTimeDesc);
  } else if (options.view === "all") {
    filtered.sort((a, b) => {
      const dateCmp = normalizeReservationDateYmd(
        b.reservation_date,
      ).localeCompare(normalizeReservationDateYmd(a.reservation_date));
      if (dateCmp !== 0) return dateCmp;
      return compareByTimeAsc(a, b);
    });
  } else {
    filtered.sort(compareByDateAscTimeAsc);
  }

  const groupMap = new Map<string, ReservationDayGroup>();
  const orderedGroups: ReservationDayGroup[] = [];

  for (const row of filtered) {
    const dateYmd = normalizeReservationDateYmd(row.reservation_date);
    let group = groupMap.get(dateYmd);
    if (!group) {
      group = {
        dateYmd,
        dayLabel: formatReservationDayLabel(dateYmd, todayYmd),
        totalCount: 0,
        confirmedTables: 0,
        confirmedGuests: 0,
        pendingCount: 0,
        lunch: [],
        dinner: [],
      };
      groupMap.set(dateYmd, group);
      orderedGroups.push(group);
    }

    group.totalCount += 1;
    if (row.status === "confirmed") {
      group.confirmedTables += 1;
      group.confirmedGuests += Number(row.party_size) || 0;
    } else if (row.status === "pending") {
      group.pendingCount += 1;
    }

    const timeHm = formatReservationTimeHm(row.reservation_time);
    if (reservationShift(timeHm) === "lunch") {
      group.lunch.push(row);
    } else {
      group.dinner.push(row);
    }
  }

  if (!useSelectedDate && options.view === "past") {
    for (const group of orderedGroups) {
      group.lunch.sort((a, b) =>
        formatReservationTimeHm(b.reservation_time).localeCompare(
          formatReservationTimeHm(a.reservation_time),
        ),
      );
      group.dinner.sort((a, b) =>
        formatReservationTimeHm(b.reservation_time).localeCompare(
          formatReservationTimeHm(a.reservation_time),
        ),
      );
    }
  }

  return orderedGroups;
}

export function normalizeWhatsAppPhone(phone: string): string | null {
  const cleaned = phone.trim().replace(/[\s().\-/]/g, "");
  if (!cleaned) return null;

  let digits: string;
  if (cleaned.startsWith("+")) {
    digits = cleaned.slice(1);
  } else if (cleaned.startsWith("00")) {
    digits = cleaned.slice(2);
  } else if (cleaned.startsWith("0")) {
    digits = `49${cleaned.slice(1)}`;
  } else {
    digits = cleaned;
  }

  digits = digits.replace(/\D/g, "");
  if (digits.length < 7) return null;
  return digits;
}

export function buildReservationReplyMessage(
  row: AdminReservationRow,
  restaurantName: string,
  kind: "confirmed" | "declined",
): string {
  const dateDe = formatReservationDateDe(row.reservation_date);
  const timeHm = formatReservationTimeHm(row.reservation_time);
  const personWord = row.party_size === 1 ? "Person" : "Personen";
  const venue = restaurantName.trim() || "Pizzeria Adria";

  if (kind === "confirmed") {
    return (
      `Hallo ${row.customer_name}, vielen Dank für Ihre Reservierungsanfrage! ` +
      `Gerne bestätigen wir Ihren Tisch bei ${venue} am ${dateDe} um ${timeHm} Uhr ` +
      `für ${row.party_size} ${personWord} (Nr. ${row.reservation_number}). ` +
      `Wir freuen uns auf Ihren Besuch!`
    );
  }

  return (
    `Hallo ${row.customer_name}, vielen Dank für Ihre Reservierungsanfrage bei ${venue} ` +
    `am ${dateDe} um ${timeHm} Uhr für ${row.party_size} ${personWord} ` +
    `(Nr. ${row.reservation_number}). Leider können wir diese Reservierung zu dieser Uhrzeit ` +
    `nicht annehmen. Bitte rufen Sie uns gerne an, damit wir eine Alternative finden.`
  );
}

export function buildWhatsAppReplyUrl(
  row: AdminReservationRow,
  restaurantName: string,
  kind: "confirmed" | "declined",
): string | null {
  const digits = normalizeWhatsAppPhone(row.customer_phone);
  if (!digits) return null;
  const text = buildReservationReplyMessage(row, restaurantName, kind);
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export function buildMailtoReplyUrl(
  row: AdminReservationRow,
  restaurantName: string,
  kind: "confirmed" | "declined",
): string | null {
  const email = row.customer_email?.trim();
  if (!email) return null;
  const venue = restaurantName.trim() || "Pizzeria Adria";
  const subject =
    kind === "confirmed"
      ? `Reservierung bestätigt (${row.reservation_number}) – ${venue}`
      : `Ihre Reservierungsanfrage (${row.reservation_number}) – ${venue}`;
  const body = buildReservationReplyMessage(row, venue, kind);
  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export const ADRIA_RESERVATIONS_SOUND_STORAGE_KEY =
  "adria_reservations_sound_enabled";

type StringStorage = Pick<Storage, "getItem" | "setItem">;

export function readReservationsSoundEnabled(
  storage: StringStorage | null | undefined,
): boolean {
  if (!storage) return false;
  try {
    return storage.getItem(ADRIA_RESERVATIONS_SOUND_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function writeReservationsSoundEnabled(
  storage: StringStorage | null | undefined,
  enabled: boolean,
): void {
  if (!storage) return;
  try {
    storage.setItem(ADRIA_RESERVATIONS_SOUND_STORAGE_KEY, enabled ? "1" : "0");
  } catch {
    // Storage unavailable
  }
}
