import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  adminOrderDrawerHeaderClass,
  adminOrderFulfillmentDisplayTheme,
  adminOrderFulfillmentTheme,
} from "@/lib/admin/admin-order-fulfillment-theme";

describe("adminOrderFulfillmentTheme", () => {
  it("returns distinct class tokens for pickup and delivery", () => {
    const pickup = adminOrderFulfillmentTheme("pickup");
    const delivery = adminOrderFulfillmentTheme("delivery");
    assert.notEqual(pickup.accentBarClass, delivery.accentBarClass);
    assert.notEqual(pickup.drawerHeaderClass, delivery.drawerHeaderClass);
    assert.match(pickup.accentBarClass, /pickup/);
    assert.match(delivery.accentBarClass, /delivery/);
  });
});

describe("adminOrderDrawerHeaderClass", () => {
  it("uses amber header for pending orders", () => {
    const pending = adminOrderDrawerHeaderClass("delivery", "pending");
    assert.match(pending, /status-warning/);
    const active = adminOrderDrawerHeaderClass("pickup", "preparing");
    assert.match(active, /fulfillment-pickup-header/);
  });
});

describe("adminOrderFulfillmentDisplayTheme", () => {
  it("uses amber accent and headline for pending orders", () => {
    const pending = adminOrderFulfillmentDisplayTheme("delivery", "pending");
    assert.match(pending.accentBarClass, /status-warning/);
    assert.match(pending.headlineClass, /status-warning/);
    const active = adminOrderFulfillmentDisplayTheme("pickup", "preparing");
    assert.match(active.accentBarClass, /fulfillment-pickup/);
    assert.match(active.headlineClass, /fulfillment-pickup/);
  });
});