import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  canTransition,
  customerStatusLabel,
  nextStatusForFulfillment,
} from "@/lib/ordering/status";

describe("order status transitions", () => {
  it("allows pending to confirmed", () => {
    assert.equal(canTransition("pending", "confirmed"), true);
    assert.equal(canTransition("pending", "preparing"), false);
  });

  it("maps customer labels in German", () => {
    assert.equal(customerStatusLabel("pending", "pickup"), "Wartet auf Bestätigung");
    assert.equal(customerStatusLabel("out_for_delivery", "delivery"), "Unterwegs");
    assert.equal(
      customerStatusLabel("ready", "delivery"),
      "Bereit für die Lieferung",
    );
    assert.equal(customerStatusLabel("ready", "pickup"), "Abholbereit");
  });

  it("picks delivery ready state", () => {
    assert.equal(nextStatusForFulfillment("delivery", "ready"), "out_for_delivery");
    assert.equal(nextStatusForFulfillment("pickup", "ready"), "ready");
  });
});