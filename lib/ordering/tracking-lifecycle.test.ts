import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  getActiveStepIndex,
  getTrackingSteps,
  isActiveOrderStatus,
  isTerminalOrderStatus,
  stepStateAtIndex,
  statusHeadline,
} from "@/lib/ordering/tracking-lifecycle";

describe("tracking lifecycle", () => {
  it("lists pickup steps without delivery-only stage", () => {
    const steps = getTrackingSteps("pickup");
    assert.equal(steps.length, 5);
    assert.ok(!steps.some((s) => s.id === "out_for_delivery"));
    assert.equal(steps[steps.length - 1].id, "completed");
  });

  it("lists delivery steps including out_for_delivery", () => {
    const steps = getTrackingSteps("delivery");
    assert.equal(steps.length, 6);
    assert.deepEqual(
      steps.map((s) => s.id),
      [
        "pending",
        "confirmed",
        "preparing",
        "ready",
        "out_for_delivery",
        "completed",
      ],
    );
  });

  it("maps active step index for pickup flow", () => {
    assert.equal(getActiveStepIndex("pending", "pickup"), 0);
    assert.equal(getActiveStepIndex("preparing", "pickup"), 2);
    assert.equal(getActiveStepIndex("ready", "pickup"), 3);
    assert.equal(getActiveStepIndex("completed", "pickup"), 4);
    assert.equal(getActiveStepIndex("cancelled", "pickup"), -1);
  });

  it("maps delivery ready and out_for_delivery indices", () => {
    assert.equal(getActiveStepIndex("ready", "delivery"), 3);
    assert.equal(getActiveStepIndex("out_for_delivery", "delivery"), 4);
    assert.equal(getActiveStepIndex("completed", "delivery"), 5);
  });

  it("classifies terminal vs active orders", () => {
    assert.equal(isTerminalOrderStatus("completed"), true);
    assert.equal(isTerminalOrderStatus("cancelled"), true);
    assert.equal(isActiveOrderStatus("preparing"), true);
    assert.equal(isActiveOrderStatus("completed"), false);
  });

  it("derives step states from active index", () => {
    assert.equal(stepStateAtIndex(0, 2), "done");
    assert.equal(stepStateAtIndex(2, 2), "current");
    assert.equal(stepStateAtIndex(4, 2), "upcoming");
    assert.equal(stepStateAtIndex(0, -1), "upcoming");
  });

  it("uses pickup headline when ready for pickup", () => {
    assert.equal(
      statusHeadline("ready", "pickup"),
      "Deine Bestellung kann abgeholt werden",
    );
    assert.equal(
      statusHeadline("ready", "delivery"),
      "Alles fertig für die Lieferung",
    );
  });
});