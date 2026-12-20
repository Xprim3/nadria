import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { salesCsvFilename, salesOrdersToCsv } from "@/lib/admin/sales/csv";

describe("sales csv export", () => {
  it("escapes commas in customer names", () => {
    const csv = salesOrdersToCsv([
      {
        order_number: "A-100",
        status: "completed",
        fulfillment_type: "pickup",
        created_at: "2026-12-20T11:00:00.000Z",
        customer_name: "O'Brien, Pat",
        customer_phone: "+491234",
        payment_method: "cash",
        payment_status: "unpaid",
        total_cents: 1999,
      },
    ]);
    assert.match(csv, /"O'Brien, Pat"/);
    assert.match(csv, /19\.99/);
  });

  it("builds stable filenames", () => {
    assert.equal(
      salesCsvFilename("2026-12-01", "2026-12-01"),
      "sales-orders-2026-12-01.csv",
    );
    assert.equal(
      salesCsvFilename("2026-12-01", "2026-12-07"),
      "sales-orders-2026-12-01_to_2026-12-07.csv",
    );
  });
});