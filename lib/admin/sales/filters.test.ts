import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  matchesPaymentFilter,
  matchesSearchQuery,
  parseSalesPaymentFilter,
} from "@/lib/admin/sales/filters";

describe("sales filters", () => {
  it("parses payment filters safely", () => {
    assert.equal(parseSalesPaymentFilter("paid"), "paid");
    assert.equal(parseSalesPaymentFilter("bogus"), "all");
  });

  it("matches payment status filters", () => {
    assert.equal(
      matchesPaymentFilter("paid", "paypal", "paid"),
      true,
    );
    assert.equal(
      matchesPaymentFilter("unpaid", "cash", "unpaid"),
      true,
    );
    assert.equal(
      matchesPaymentFilter("paid", "cash", "unpaid"),
      false,
    );
  });

  it("matches search across order number and customer fields", () => {
    const order = {
      order_number: "ORD-42",
      customer_name: "Sam Taylor",
      customer_phone: "+49170",
    };
    assert.equal(matchesSearchQuery("ord-42", order), true);
    assert.equal(matchesSearchQuery("taylor", order), true);
    assert.equal(matchesSearchQuery("missing", order), false);
  });
});