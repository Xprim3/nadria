import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getOpenStatus } from "@/lib/open-status";
import type { HoursRow } from "@/lib/ordering/hours";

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

describe("ordering storefront open status", () => {
  it("recomputes open status from cached hours on each request", () => {
    const mondayNoon = new Date("2026-01-05T12:00:00+01:00");
    const status = getOpenStatus(mondayNoon, weekdayHours);
    assert.equal(status.state, "open");
  });
});