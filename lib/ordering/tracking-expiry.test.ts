import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  isOrderTrackingExpired,
  ORDER_TRACKING_TTL_HOURS,
  orderTrackingExpiresAt,
} from "@/lib/ordering/tracking-expiry";

describe("order tracking expiry", () => {
  it("expires exactly ORDER_TRACKING_TTL_HOURS after creation", () => {
    const created = new Date("2026-01-01T12:00:00.000Z");
    const expires = orderTrackingExpiresAt(created);
    assert.equal(
      expires.toISOString(),
      new Date("2026-01-02T12:00:00.000Z").toISOString(),
    );
    assert.equal(ORDER_TRACKING_TTL_HOURS, 24);
  });

  it("is not expired before the cutoff", () => {
    const created = "2026-06-01T10:00:00.000Z";
    const now = new Date("2026-06-02T09:59:59.999Z");
    assert.equal(isOrderTrackingExpired(created, now), false);
  });

  it("is expired at and after the cutoff", () => {
    const created = "2026-06-01T10:00:00.000Z";
    const atCutoff = new Date("2026-06-02T10:00:00.000Z");
    const after = new Date("2026-06-02T10:00:01.000Z");
    assert.equal(isOrderTrackingExpired(created, atCutoff), true);
    assert.equal(isOrderTrackingExpired(created, after), true);
  });
});