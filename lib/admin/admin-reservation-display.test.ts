import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  formatAdminReservationWhen,
  normalizeReservationDateYmd,
} from "@/lib/admin/admin-reservation-display";

describe("normalizeReservationDateYmd", () => {
  it("passes through plain dates", () => {
    assert.equal(normalizeReservationDateYmd("2026-12-25"), "2026-12-25");
  });

  it("strips ISO midnight timestamps from Postgres date columns", () => {
    assert.equal(
      normalizeReservationDateYmd("2026-12-25T00:00:00.000Z"),
      "2026-12-25",
    );
  });
});

describe("formatAdminReservationWhen", () => {
  it("formats a readable Berlin date and time", () => {
    const label = formatAdminReservationWhen(
      "2026-12-25T00:00:00.000Z",
      "19:30:00",
    );
    assert.match(label, /^[A-Za-z]{3}, 25 Dec 2026 at 19:30$/);
  });
});