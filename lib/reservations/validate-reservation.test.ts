import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { HoursRow } from "@/lib/ordering/hours";
import { ReservationValidationError } from "@/lib/reservations/errors";
import { validateCreateReservationInput } from "@/lib/reservations/validate-reservation";

const allWeek: HoursRow[] = Array.from({ length: 7 }, (_, day_of_week) => ({
  day_of_week,
  is_closed: false,
  open_time: "11:00",
  close_time: "22:00",
  second_open_time: null,
  second_close_time: null,
}));

describe("validateCreateReservationInput", () => {
  it("accepts a valid reservation", () => {
    const now = new Date("2026-06-01T10:00:00+02:00");
    const result = validateCreateReservationInput({
      body: {
        reservationDate: "2026-06-05",
        reservationTime: "18:30",
        partySize: 4,
        customerName: "Max Mustermann",
        customerPhone: "+49 170 1234567",
      },
      hours: allWeek,
      slotIntervalMinutes: 30,
      now,
    });
    assert.equal(result.partySize, 4);
  });

  it("rejects invalid party size", () => {
    const now = new Date("2026-06-01T10:00:00+02:00");
    assert.throws(
      () =>
        validateCreateReservationInput({
          body: {
            reservationDate: "2026-06-05",
            reservationTime: "18:30",
            partySize: 25,
            customerName: "Max",
            customerPhone: "1234567",
          },
          hours: allWeek,
          slotIntervalMinutes: 30,
          now,
        }),
      (err: unknown) =>
        err instanceof ReservationValidationError && err.code === "party_size",
    );
  });
});