import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  addDaysYmd,
  daysBetweenInclusive,
  resolveSalesDateRange,
} from "@/lib/admin/sales/date-range";
import { getTodayYmdInZone } from "@/lib/format";

describe("sales date range", () => {
  it("resolves today as a single Berlin day", () => {
    const today = getTodayYmdInZone("Europe/Berlin");
    const range = resolveSalesDateRange({ preset: "today" });
    assert.ok(!("error" in range));
    assert.equal(range.fromYmd, today);
    assert.equal(range.toYmd, today);
    assert.equal(range.dayCount, 1);
  });

  it("resolves last 7 days as 7 inclusive days ending today", () => {
    const today = getTodayYmdInZone("Europe/Berlin");
    const range = resolveSalesDateRange({ preset: "last7" });
    assert.ok(!("error" in range));
    assert.equal(range.toYmd, today);
    assert.equal(range.fromYmd, addDaysYmd(today, -6));
    assert.equal(range.dayCount, 7);
    assert.equal(
      daysBetweenInclusive(range.prevFromYmd, range.prevToYmd),
      7,
    );
  });

  it("rejects inverted custom ranges", () => {
    const range = resolveSalesDateRange({
      preset: "custom",
      customFromYmd: "2026-12-10",
      customToYmd: "2026-12-01",
    });
    assert.ok("error" in range);
  });
});