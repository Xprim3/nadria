import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  assertOrderingAllowedNow,
  isRestaurantOpenNow,
  scheduledSlotIsValid,
} from "@/lib/ordering/hours";
import type { HoursRow } from "@/lib/ordering/hours";

const hours: HoursRow[] = [
  {
    day_of_week: 0,
    is_closed: false,
    open_time: "11:00:00",
    close_time: "22:00:00",
    second_open_time: null,
    second_close_time: null,
  },
];

describe("ordering hours", () => {
  it("detects open status inside interval", () => {
    const mondayNoon = new Date("2025-01-06T12:00:00+01:00");
    assert.equal(isRestaurantOpenNow(mondayNoon, hours), true);
  });

  it("validates scheduled slots on interval grid", () => {
    const monday = new Date("2025-01-06T18:30:00+01:00");
    assert.equal(scheduledSlotIsValid(monday, hours, 15), true);
  });

  it("blocks asap orders when closed without preorders", () => {
    const sundayNight = new Date("2025-01-05T23:30:00+01:00");
    assert.throws(() =>
      assertOrderingAllowedNow({
        at: sundayNight,
        hours,
        allowPreorders: false,
        requestedTimeType: "asap",
        requestedFor: null,
        slotIntervalMinutes: 15,
      }),
    );
  });

  it("blocks asap when closed even if preorders are enabled", () => {
    const sundayNight = new Date("2025-01-05T23:30:00+01:00");
    assert.throws(() =>
      assertOrderingAllowedNow({
        at: sundayNight,
        hours,
        allowPreorders: true,
        requestedTimeType: "asap",
        requestedFor: null,
        slotIntervalMinutes: 15,
      }),
    );
  });

  it("rejects scheduled slots on a future calendar day", () => {
    const mondayNoon = new Date("2025-01-06T12:00:00+01:00");
    const tuesdayNoon = new Date("2025-01-07T12:00:00+01:00");
    assert.throws(() =>
      assertOrderingAllowedNow({
        at: mondayNoon,
        hours,
        allowPreorders: true,
        requestedTimeType: "scheduled",
        requestedFor: tuesdayNoon,
        slotIntervalMinutes: 15,
      }),
    );
  });
});