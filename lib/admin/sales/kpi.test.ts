import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  averageTicketCents,
  buildDailySeries,
  buildFulfillmentBuckets,
  percentChangeLabel,
} from "@/lib/admin/sales/kpi";

describe("sales kpi helpers", () => {
  it("formats percent change with N/A when previous is zero", () => {
    assert.equal(percentChangeLabel(0, 0), "0%");
    assert.equal(percentChangeLabel(10, 0), "N/A");
    assert.equal(percentChangeLabel(11, 10), "+10%");
    assert.equal(percentChangeLabel(9, 10), "-10%");
  });

  it("computes average ticket safely", () => {
    assert.equal(averageTicketCents(1000, 4), 250);
    assert.equal(averageTicketCents(0, 0), 0);
  });

  it("builds fulfillment buckets for delivery and pickup", () => {
    const buckets = buildFulfillmentBuckets([
      { fulfillment_type: "delivery", total_cents: 1200 },
      { fulfillment_type: "pickup", total_cents: 800 },
      { fulfillment_type: "delivery", total_cents: 500 },
    ]);
    assert.equal(buckets.find((b) => b.fulfillment === "delivery")?.orderCount, 2);
    assert.equal(buckets.find((b) => b.fulfillment === "pickup")?.totalCents, 800);
  });

  it("fills missing days in daily series", () => {
    const series = buildDailySeries(["2026-12-01", "2026-12-02"], [
      { berlin_ymd: "2026-12-02", total_cents: 500 },
    ]);
    assert.equal(series[0]?.orderCount, 0);
    assert.equal(series[1]?.totalCents, 500);
  });
});