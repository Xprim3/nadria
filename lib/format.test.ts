import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatOpeningHoursLine, weekdayLabel } from "./format";

describe("weekdayLabel (de)", () => {
  it("uses German long names", () => {
    assert.equal(weekdayLabel(0, "long", "de"), "Montag");
    assert.equal(weekdayLabel(3, "long", "de"), "Donnerstag");
  });
});

describe("formatOpeningHoursLine", () => {
  it("joins split intervals with und", () => {
    const line = formatOpeningHoursLine({
      is_closed: false,
      open_time: "11:00:00",
      close_time: "14:00:00",
      second_open_time: "17:00:00",
      second_close_time: "22:00:00",
    });
    assert.equal(line, "11:00 – 14:00 und 17:00 – 22:00");
  });

  it("returns Geschlossen when closed", () => {
    assert.equal(
      formatOpeningHoursLine({
        is_closed: true,
        open_time: null,
        close_time: null,
        second_open_time: null,
        second_close_time: null,
      }),
      "Geschlossen",
    );
  });
});