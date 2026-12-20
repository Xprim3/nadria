import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseSalesRangeFromSearchParams } from "@/lib/admin/sales/parse-request";

describe("sales parse request", () => {
  it("requires custom dates when range is custom", () => {
    const result = parseSalesRangeFromSearchParams(
      new URLSearchParams({ range: "custom" }),
    );
    assert.ok("error" in result);
    assert.equal(result.status, 400);
  });

  it("parses a valid custom range", () => {
    const result = parseSalesRangeFromSearchParams(
      new URLSearchParams({
        range: "custom",
        from: "2026-12-01",
        to: "2026-12-07",
      }),
    );
    assert.ok(!("error" in result));
    assert.equal(result.fromYmd, "2026-12-01");
    assert.equal(result.toYmd, "2026-12-07");
  });
});