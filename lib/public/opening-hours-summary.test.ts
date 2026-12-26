import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatHeroOpeningHoursSummary } from "./opening-hours-summary";

describe("formatHeroOpeningHoursSummary", () => {
  it("groups consecutive days and uses bis for times", () => {
    const summary = formatHeroOpeningHoursSummary([
      {
        day_of_week: 0,
        is_closed: true,
        open_time: null,
        close_time: null,
        second_open_time: null,
        second_close_time: null,
      },
      {
        day_of_week: 1,
        is_closed: false,
        open_time: "11:00",
        close_time: "14:00",
        second_open_time: "17:00",
        second_close_time: "22:00",
      },
      {
        day_of_week: 2,
        is_closed: false,
        open_time: "11:00",
        close_time: "14:00",
        second_open_time: "17:00",
        second_close_time: "22:00",
      },
    ]);
    assert.equal(summary, "Di bis Mi: 11:00 bis 14:00, 17:00 bis 22:00 Uhr");
    assert.doesNotMatch(summary!, /[–—]/);
  });
});