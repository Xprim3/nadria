import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ORDERING_MOBILE_FLOATING_ABOVE_CART_CLASS } from "@/lib/ordering/ordering-mobile-layout";

describe("ordering mobile layout", () => {
  it("positions floating controls above the cart bar with safe-area inset", () => {
    assert.match(ORDERING_MOBILE_FLOATING_ABOVE_CART_CLASS, /^bottom-\[calc\(/);
    assert.match(
      ORDERING_MOBILE_FLOATING_ABOVE_CART_CLASS,
      /env\(safe-area-inset-bottom/,
    );
  });
});