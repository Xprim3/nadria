import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildSalesDashboardPayload } from "@/lib/admin/sales/dashboard-aggregate";

describe("sales dashboard aggregate", () => {
  it("handles empty periods without NaN KPIs", () => {
    const payload = buildSalesDashboardPayload({
      range: {
        preset: "today",
        fromYmd: "2026-12-20",
        toYmd: "2026-12-20",
        prevFromYmd: "2026-12-19",
        prevToYmd: "2026-12-19",
        dayCount: 1,
        dayYmds: ["2026-12-20"],
      },
      currentRows: [],
      previousRows: [],
    });
    assert.equal(payload.kpis.orderCount, 0);
    assert.equal(payload.kpis.totalSalesCents, 0);
    assert.equal(payload.kpis.averageTicketCents, 0);
    assert.equal(payload.kpis.orderCountChange, "0%");
  });

  it("excludes cancelled revenue from totals", () => {
    const payload = buildSalesDashboardPayload({
      range: {
        preset: "today",
        fromYmd: "2026-12-20",
        toYmd: "2026-12-20",
        prevFromYmd: "2026-12-19",
        prevToYmd: "2026-12-19",
        dayCount: 1,
        dayYmds: ["2026-12-20"],
      },
      currentRows: [
        ...(["pending", "failed", "refunded", "unpaid", "partially_refunded"] as const).map(payment_status => ({
          status: "completed", payment_status, payment_method: "paypal",
          fulfillment_type: "pickup", total_cents: 2000, refunded_cents: 500,
          berlin_ymd: "2026-12-20",
        })),
        {
          status: "completed",
          fulfillment_type: "pickup",
          payment_method: "cash",
          payment_status: "paid",
          total_cents: 1000,
          berlin_ymd: "2026-12-20",
        },
        {
          status: "cancelled",
          fulfillment_type: "delivery",
          payment_method: "paypal",
          payment_status: "paid",
          total_cents: 5000,
          berlin_ymd: "2026-12-20",
        },
      ],
      previousRows: [],
    });
    assert.equal(payload.kpis.orderCount, 7);
    assert.equal(payload.kpis.totalSalesCents, 2500);
    assert.equal(payload.dailyCurrent[0].totalCents, 2500);
    assert.equal(payload.kpis.averageTicketCents, 1250);
  });
});