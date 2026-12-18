import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { HoursRow } from "@/lib/ordering/hours";
import {
  generateReservationTimeSlots,
  listReservationDateOptions,
} from "@/lib/reservations/reservation-slots";

const weekdayHours: HoursRow[] = [
  {
    day_of_week: 0,
    is_closed: false,
    open_time: "11:00",
    close_time: "22:00",
    second_open_time: null,
    second_close_time: null,
  },
];

describe("reservation slots", () => {
  it("lists open dates within horizon", () => {
    const now = new Date("2026-06-01T10:00:00+02:00");
    const options = listReservationDateOptions(weekdayHours, now, 3);
    assert.ok(options.length >= 1);
    assert.match(options[0]?.value ?? "", /^\d{4}-\d{2}-\d{2}$/);
  });

  it("generates time slots for a weekday", () => {
    const now = new Date("2026-06-01T10:00:00+02:00");
    const monday =
      listReservationDateOptions(weekdayHours, now, 7).find((d) =>
        d.label.toLowerCase().includes("mo"),
      )?.value ?? "2026-06-01";
    const slots = generateReservationTimeSlots({
      dateYmd: monday,
      now,
      hours: weekdayHours,
      intervalMinutes: 30,
    });
    assert.ok(slots.length > 0);
    assert.ok(slots.some((s) => s.label.includes("Uhr")));
  });
});