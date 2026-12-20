import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  adminStatusLabel,
  canTransition,
  customerStatusLabel,
  nextStatusForFulfillment,
} from "@/lib/ordering/status";

describe("order status transitions", () => {
  it("allows pending to preparing on accept", () => {
    assert.equal(canTransition("pending", "preparing"), true);
    assert.equal(canTransition("pending", "confirmed"), true);
  });

  it("allows legacy confirmed to skip preparing", () => {
    assert.equal(canTransition("confirmed", "ready"), true);
    assert.equal(canTransition("confirmed", "out_for_delivery"), true);
    assert.equal(canTransition("confirmed", "preparing"), true);
  });

  it("allows one-step finish from preparing to completed", () => {
    assert.equal(canTransition("preparing", "completed"), true);
    assert.equal(canTransition("confirmed", "completed"), true);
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

  it("maps legacy confirmed to Preparing for admin UI", () => {
    assert.equal(adminStatusLabel("confirmed"), "Preparing");
    assert.equal(adminStatusLabel("pending"), "Pending");
  });
});