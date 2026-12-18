import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  customerPostalMatchesZone,
  findActiveDeliveryZoneForPostal,
} from "@/lib/ordering/delivery-zone-postal";

const zone = {
  id: "z1",
  name: "Quint",
  postal_code: "54295, 54296",
  fee_cents: 0,
  min_order_cents: 0,
  is_active: true,
};

describe("customerPostalMatchesZone", () => {
  it("allows any PLZ when zone has no postal codes configured", () => {
    assert.equal(
      customerPostalMatchesZone("12345", { ...zone, postal_code: null }),
      true,
    );
  });

  it("matches configured postal codes", () => {
    assert.equal(customerPostalMatchesZone("54295", zone), true);
    assert.equal(customerPostalMatchesZone("54 296", zone), true);
    assert.equal(customerPostalMatchesZone("54290", zone), false);
  });
});

describe("findActiveDeliveryZoneForPostal", () => {
  it("returns matching active zone", () => {
    const hit = findActiveDeliveryZoneForPostal([zone], "54295");
    assert.equal(hit?.id, "z1");
  });
});