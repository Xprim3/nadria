import assert from "node:assert/strict";
import test from "node:test";
import {
  addDaysYmd,
  buildMailtoReplyUrl,
  buildReservationReplyMessage,
  buildWhatsAppReplyUrl,
  computeReservationStats,
  filterAndGroupReservations,
  formatReservationDateDe,
  formatReservationDayLabel,
  formatReservationTimeHm,
  normalizeReservationDateYmd,
  normalizeWhatsAppPhone,
  readReservationsSoundEnabled,
  reservationShift,
  writeReservationsSoundEnabled,
  type AdminReservationRow,
} from "./admin-reservations";

function makeRow(
  overrides: Partial<AdminReservationRow> & { id: string },
): AdminReservationRow {
  return {
    reservation_number: "RES-20261226-001",
    status: "confirmed",
    reservation_date: "2026-12-26",
    reservation_time: "19:00:00",
    party_size: 4,
    customer_name: "Anna Müller",
    customer_phone: "0170 1234567",
    customer_email: "anna@example.de",
    notes: null,
    admin_note: null,
    created_at: "2026-12-26T12:00:00.000Z",
    updated_at: "2026-12-26T12:00:00.000Z",
    ...overrides,
  };
}

test("normalizeReservationDateYmd handles plain dates and ISO timestamps", () => {
  assert.equal(normalizeReservationDateYmd("2026-12-26"), "2026-12-26");
  assert.equal(
    normalizeReservationDateYmd("2026-12-26T00:00:00.000Z"),
    "2026-12-26",
  );
  assert.equal(
    normalizeReservationDateYmd(" 2026-12-27T23:30:00+01:00 "),
    "2026-12-27",
  );
  assert.equal(normalizeReservationDateYmd("not-a-date"), "not-a-date");
});

test("formatReservationTimeHm strips seconds", () => {
  assert.equal(formatReservationTimeHm("19:30:00"), "19:30");
  assert.equal(formatReservationTimeHm("08:15"), "08:15");
});

test("addDaysYmd handles month/year rollover cleanly", () => {
  assert.equal(addDaysYmd("2026-12-31", 1), "2027-01-01");
  assert.equal(addDaysYmd("2026-03-01", -1), "2026-02-28");
  assert.equal(addDaysYmd("2026-10-25", 1), "2026-10-26");
});

test("formatReservationDayLabel adds Today/Tomorrow/Yesterday and year only when needed", () => {
  assert.equal(
    formatReservationDayLabel("2026-12-26", "2026-12-26"),
    "Today · Sat, 26 Dec",
  );
  assert.equal(
    formatReservationDayLabel("2026-12-27", "2026-12-26"),
    "Tomorrow · Sun, 27 Dec",
  );
  assert.equal(
    formatReservationDayLabel("2026-12-25", "2026-12-26"),
    "Yesterday · Fri, 25 Dec",
  );
  assert.equal(
    formatReservationDayLabel("2027-01-02", "2026-12-26"),
    "Sat, 2 Jan 2027",
  );
});

test("formatReservationDateDe formats German dates", () => {
  assert.match(formatReservationDateDe("2026-12-26"), /26\.12\.2026$/);
});

test("reservationShift splits lunch before 16:00 and dinner at/after 16:00", () => {
  assert.equal(reservationShift("12:00"), "lunch");
  assert.equal(reservationShift("15:59:00"), "lunch");
  assert.equal(reservationShift("16:00:00"), "dinner");
  assert.equal(reservationShift("21:30"), "dinner");
});

test("computeReservationStats summarizes counts, lunch/dinner split, and next arrival", () => {
  // 2026-12-26 14:30 CET = 13:30 UTC
  const now = new Date("2026-12-26T13:30:00.000Z");
  const rows = [
    makeRow({
      id: "1",
      reservation_date: "2026-12-26",
      reservation_time: "12:30:00",
      party_size: 2,
      status: "confirmed",
    }),
    makeRow({
      id: "2",
      reservation_date: "2026-12-26",
      reservation_time: "18:00:00",
      party_size: 4,
      status: "confirmed",
      customer_name: "Lukas",
    }),
    makeRow({
      id: "3",
      reservation_date: "2026-12-26",
      reservation_time: "19:30:00",
      party_size: 6,
      status: "pending",
      customer_name: "Pending Today",
    }),
    makeRow({
      id: "4",
      reservation_date: "2026-12-27",
      reservation_time: "20:00:00",
      party_size: 3,
      status: "confirmed",
    }),
    makeRow({
      id: "5",
      reservation_date: "2026-12-27",
      reservation_time: "18:30:00",
      party_size: 5,
      status: "pending",
    }),
    makeRow({
      id: "6",
      reservation_date: "2026-12-26",
      reservation_time: "17:00:00",
      party_size: 8,
      status: "cancelled",
    }),
  ];

  const stats = computeReservationStats(rows, now);
  assert.equal(stats.pendingCount, 2);
  assert.equal(stats.todayConfirmedTables, 2);
  assert.equal(stats.todayConfirmedGuests, 6);
  assert.equal(stats.todayLunchGuests, 2);
  assert.equal(stats.todayDinnerGuests, 4);
  assert.equal(stats.todayPendingCount, 1);
  assert.equal(stats.tomorrowConfirmedTables, 1);
  assert.equal(stats.tomorrowConfirmedGuests, 3);
  assert.equal(stats.tomorrowPendingCount, 1);
  assert.equal(stats.nextArrival?.id, "2");
});

test("computeReservationStats falls back to next pending when no confirmed left today", () => {
  const now = new Date("2026-12-26T17:00:00.000Z"); // 18:00 CET
  const rows = [
    makeRow({
      id: "1",
      reservation_date: "2026-12-26",
      reservation_time: "12:00:00",
      status: "confirmed",
    }),
    makeRow({
      id: "2",
      reservation_date: "2026-12-26",
      reservation_time: "19:30:00",
      status: "pending",
    }),
  ];
  const stats = computeReservationStats(rows, now);
  assert.equal(stats.nextArrival?.id, "2");
});

test("filterAndGroupReservations supports all views, search, and selectedDate", () => {
  const now = new Date("2026-12-26T13:30:00.000Z");
  const rows = [
    makeRow({
      id: "past",
      reservation_date: "2026-12-20",
      reservation_time: "19:00",
      status: "completed",
      customer_name: "Past Guest",
    }),
    makeRow({
      id: "today-lunch",
      reservation_date: "2026-12-26",
      reservation_time: "12:30",
      status: "confirmed",
      party_size: 2,
      customer_name: "Lunch Guest",
      admin_note: "Table 3",
    }),
    makeRow({
      id: "today-dinner",
      reservation_date: "2026-12-26",
      reservation_time: "19:30",
      status: "pending",
      party_size: 4,
      customer_name: "Dinner Pending",
    }),
    makeRow({
      id: "tomorrow",
      reservation_date: "2026-12-27",
      reservation_time: "20:00",
      status: "confirmed",
      party_size: 5,
      customer_name: "Tomorrow Guest",
    }),
    makeRow({
      id: "future",
      reservation_date: "2026-12-30",
      reservation_time: "18:00",
      status: "confirmed",
      party_size: 3,
      customer_name: "Future Guest",
    }),
  ];

  const today = filterAndGroupReservations(rows, { view: "today", now });
  assert.equal(today.length, 1);
  assert.equal(today[0].lunch.map((r) => r.id).join(","), "today-lunch");
  assert.equal(today[0].dinner.map((r) => r.id).join(","), "today-dinner");
  assert.equal(today[0].confirmedTables, 1);
  assert.equal(today[0].confirmedGuests, 2);
  assert.equal(today[0].pendingCount, 1);

  const tomorrow = filterAndGroupReservations(rows, { view: "tomorrow", now });
  assert.equal(tomorrow.length, 1);
  assert.equal(tomorrow[0].dinner[0].id, "tomorrow");

  const upcoming = filterAndGroupReservations(rows, { view: "upcoming", now });
  assert.deepEqual(
    upcoming.map((g) => g.dateYmd),
    ["2026-12-26", "2026-12-27", "2026-12-30"],
  );

  const pending = filterAndGroupReservations(rows, { view: "pending", now });
  assert.equal(pending.length, 1);
  assert.equal(pending[0].dinner[0].id, "today-dinner");

  const past = filterAndGroupReservations(rows, { view: "past", now });
  assert.equal(past.length, 1);
  assert.equal(past[0].dinner[0].id, "past");

  const byDate = filterAndGroupReservations(rows, {
    view: "today",
    selectedDate: "2026-12-30",
    now,
  });
  assert.equal(byDate.length, 1);
  assert.equal(byDate[0].dinner[0].id, "future");

  const bySearch = filterAndGroupReservations(rows, {
    view: "all",
    search: "table 3",
    now,
  });
  assert.equal(bySearch.length, 1);
  assert.equal(bySearch[0].lunch[0].id, "today-lunch");
});

test("normalizeWhatsAppPhone converts German and international formats", () => {
  assert.equal(normalizeWhatsAppPhone("0170 123 4567"), "491701234567");
  assert.equal(normalizeWhatsAppPhone("+49 (170) 123-4567"), "491701234567");
  assert.equal(normalizeWhatsAppPhone("0049 651 12345"), "4965112345");
  assert.equal(normalizeWhatsAppPhone("491701234567"), "491701234567");
  assert.equal(normalizeWhatsAppPhone("12345"), null);
  assert.equal(normalizeWhatsAppPhone(""), null);
});

test("reply message and URL builders include German booking details", () => {
  const row = makeRow({
    id: "r1",
    party_size: 1,
    reservation_date: "2026-12-26",
    reservation_time: "19:30:00",
    customer_name: "Jonas",
    customer_phone: "0170 9876543",
    customer_email: "jonas@example.de",
    reservation_number: "RES-20261226-007",
  });

  const confirmedMsg = buildReservationReplyMessage(
    row,
    "Pizzeria Adria",
    "confirmed",
  );
  assert.match(confirmedMsg, /Jonas/);
  assert.match(confirmedMsg, /1 Person /);
  assert.match(confirmedMsg, /19:30 Uhr/);
  assert.match(confirmedMsg, /RES-20261226-007/);
  assert.match(confirmedMsg, /Pizzeria Adria/);

  const waUrl = buildWhatsAppReplyUrl(row, "Pizzeria Adria", "confirmed");
  assert.ok(waUrl?.startsWith("https://wa.me/491709876543?text="));

  const mailUrl = buildMailtoReplyUrl(row, "Pizzeria Adria", "declined");
  assert.ok(mailUrl?.startsWith("mailto:jonas@example.de?subject="));

  const noEmail = makeRow({ id: "r2", customer_email: null });
  assert.equal(buildMailtoReplyUrl(noEmail, "Pizzeria Adria", "confirmed"), null);
});

test("reservation sound storage helpers round-trip cleanly", () => {
  const store = new Map<string, string>();
  const storage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
  };
  assert.equal(readReservationsSoundEnabled(storage), false);
  writeReservationsSoundEnabled(storage, true);
  assert.equal(readReservationsSoundEnabled(storage), true);
  writeReservationsSoundEnabled(storage, false);
  assert.equal(readReservationsSoundEnabled(storage), false);
});
