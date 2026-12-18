import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  defaultAcceptEstimatedMinutes,
  FALLBACK_DELIVERY_MINUTES,
  FALLBACK_PICKUP_MINUTES,
} from "@/lib/ordering/accept-estimated-minutes";

describe("defaultAcceptEstimatedMinutes", () => {
  it("uses pickup and delivery settings when present", () => {
    assert.equal(
      defaultAcceptEstimatedMinutes("pickup", {
        default_pickup_minutes: 25,
        default_delivery_minutes: 50,
      }),
      25,
    );
    assert.equal(
      defaultAcceptEstimatedMinutes("delivery", {
        default_pickup_minutes: 25,
        default_delivery_minutes: 50,
      }),
      50,
    );
  });

  it("falls back when settings are missing or invalid", () => {
    assert.equal(
      defaultAcceptEstimatedMinutes("pickup", null),
      FALLBACK_PICKUP_MINUTES,
    );
    assert.equal(
      defaultAcceptEstimatedMinutes("delivery", undefined),
      FALLBACK_DELIVERY_MINUTES,
    );
    assert.equal(
      defaultAcceptEstimatedMinutes("pickup", { default_pickup_minutes: 0 }),
      FALLBACK_PICKUP_MINUTES,
    );
  });
});