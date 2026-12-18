import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { HoursRow } from "@/lib/ordering/hours";
import {
  formatSlotTimeLabel,
  generateTimeSlots,
} from "@/lib/ordering/slots";

const weekdayHours: HoursRow[] = [
  {
    day_of_week: 0,
    is_closed: false,
    open_time: "11:00:00",
    close_time: "22:00:00",
    second_open_time: null,
    second_close_time: null,
  },
];

describe("generateTimeSlots", () => {
  it("formats labels as time only without date", () => {
    const monday = new Date("2025-01-06T11:00:00+01:00");
    const label = formatSlotTimeLabel(new Date("2025-01-06T18:30:00+01:00"));
    assert.match(label, /^\d{2}:\d{2} Uhr$/);
    assert.equal(label.includes("."), false);
    assert.equal(label.toLowerCase().includes("mo"), false);

    const slots = generateTimeSlots({
      now: monday,
      hours: weekdayHours,
      slotIntervalMinutes: 15,
      leadMinutes: 30,
    });
    assert.ok(slots.length > 0);
    for (const slot of slots) {
      assert.match(slot.label, /^\d{2}:\d{2} Uhr$/);
      const slotDay = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Europe/Berlin",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(new Date(slot.iso));
      const nowDay = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Europe/Berlin",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(monday);
      assert.equal(slotDay, nowDay);
    }
  });

  it("does not offer slots on a future calendar day", () => {
    const mondayLate = new Date("2025-01-06T21:50:00+01:00");
    const slots = generateTimeSlots({
      now: mondayLate,
      hours: weekdayHours,
      slotIntervalMinutes: 15,
      leadMinutes: 30,
    });
    for (const slot of slots) {
      const slotDay = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Europe/Berlin",
      }).format(new Date(slot.iso));
      const today = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Europe/Berlin",
      }).format(mondayLate);
      assert.equal(slotDay, today);
    }
  });
});