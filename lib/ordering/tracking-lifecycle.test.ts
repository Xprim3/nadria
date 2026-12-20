import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  getMilestoneDefaultLabels,
  isActiveOrderStatus,
  isConnectorAfterMilestoneDone,
  isTerminalOrderStatus,
  milestoneLabel,
  milestoneState,
  MILESTONE_COUNT,
  statusHeadline,
} from "@/lib/ordering/tracking-lifecycle";

describe("tracking lifecycle (3 milestones)", () => {
  it("exposes exactly three milestones", () => {
    assert.equal(MILESTONE_COUNT, 3);
    assert.deepEqual(getMilestoneDefaultLabels("pickup"), [
      "Bestätigt",
      "Zubereitung",
      "Abgeholt",
    ]);
    assert.deepEqual(getMilestoneDefaultLabels("delivery"), [
      "Bestätigt",
      "Zubereitung",
      "Geliefert",
    ]);
  });

  it("maps pending and confirmed to milestone 1", () => {
    assert.equal(milestoneState(0, "pending", "pickup"), "current");
    assert.equal(milestoneState(0, "confirmed", "pickup"), "done");
    assert.equal(milestoneState(1, "confirmed", "pickup"), "upcoming");
  });

  it("maps preparing to milestone 2 active", () => {
    assert.equal(milestoneState(0, "preparing", "delivery"), "done");
    assert.equal(milestoneState(1, "preparing", "delivery"), "current");
    assert.equal(milestoneState(2, "preparing", "delivery"), "upcoming");
  });

  it("treats preparing after direct accept as confirmed milestone done", () => {
    assert.equal(milestoneState(0, "preparing", "pickup"), "done");
    assert.equal(milestoneState(1, "preparing", "pickup"), "current");
  });

  it("keeps delivery ready on milestone 2", () => {
    assert.equal(milestoneState(1, "ready", "delivery"), "current");
    assert.equal(milestoneState(2, "ready", "delivery"), "upcoming");
  });

  it("maps pickup ready to milestone 3 Bereit", () => {
    assert.equal(milestoneState(2, "ready", "pickup"), "current");
    assert.equal(milestoneLabel(2, "ready", "pickup"), "Bereit");
  });

  it("maps out_for_delivery to milestone 3 Unterwegs", () => {
    assert.equal(milestoneState(2, "out_for_delivery", "delivery"), "current");
    assert.equal(milestoneLabel(2, "out_for_delivery", "delivery"), "Unterwegs");
    assert.equal(isConnectorAfterMilestoneDone(1, "out_for_delivery", "delivery"), true);
  });

  it("marks all milestones done when completed", () => {
    assert.equal(milestoneState(0, "completed", "pickup"), "done");
    assert.equal(milestoneState(1, "completed", "pickup"), "done");
    assert.equal(milestoneState(2, "completed", "pickup"), "done");
  });

  it("classifies terminal vs active orders", () => {
    assert.equal(isTerminalOrderStatus("completed"), true);
    assert.equal(isTerminalOrderStatus("cancelled"), true);
    assert.equal(isActiveOrderStatus("preparing"), true);
  });

  it("uses pickup headline when ready for pickup", () => {
    assert.equal(
      statusHeadline("ready", "pickup"),
      "Deine Bestellung kann abgeholt werden",
    );
  });
});