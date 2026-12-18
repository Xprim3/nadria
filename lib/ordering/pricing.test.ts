import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { CatalogMenuItem } from "@/lib/ordering/catalog";
import {
  computeCheckoutBreakdown,
  computePriceBreakdown,
  OrderValidationError,
} from "@/lib/ordering/pricing";
import type { CartLineInput } from "@/lib/ordering/types";

function sampleItem(overrides: Partial<CatalogMenuItem> = {}): CatalogMenuItem {
  return {
    id: "item-1",
    category_id: "cat",
    name: "Pizza",
    description: null,
    price_cents: 1000,
    is_available: true,
    item_number: null,
    allergens: null,
    additives: null,
    vat_rate: 7,
    is_pickup_available: true,
    is_delivery_available: true,
    imageUrl: null,
    modifierGroups: [
      {
        id: "g1",
        name: "Größe",
        description: null,
        is_required: true,
        min_select: 1,
        max_select: 1,
        sort_order: 0,
        options: [
          {
            id: "opt-1",
            group_id: "g1",
            name: "Groß",
            price_cents: 200,
            is_available: true,
            sort_order: 0,
          },
        ],
      },
    ],
    ...overrides,
  };
}

describe("computePriceBreakdown", () => {
  it("adds modifier prices and delivery fee", () => {
    const catalog = new Map([["item-1", sampleItem()]]);
    const lines: CartLineInput[] = [
      {
        menuItemId: "item-1",
        quantity: 2,
        modifiers: [{ optionId: "opt-1" }],
      },
    ];
    const result = computePriceBreakdown({
      lines,
      catalog,
      fulfillment: "delivery",
      globalMinOrderCents: 1000,
      deliveryZone: {
        id: "z1",
        name: "Zone",
        postal_code: null,
        fee_cents: 300,
        min_order_cents: 1500,
        is_active: true,
      },
    });
    assert.equal(result.subtotalCents, 2400);
    assert.equal(result.deliveryFeeCents, 300);
    assert.equal(result.totalCents, 2700);
    assert.equal(result.effectiveMinOrderCents, 1500);
    assert.equal(result.minOrderMet, true);
  });

  it("rejects fractional quantities", () => {
    const catalog = new Map([["item-1", sampleItem({ modifierGroups: [] })]]);
    assert.throws(
      () =>
        computePriceBreakdown({
          lines: [{ menuItemId: "item-1", quantity: 1.5, modifiers: [] }],
          catalog,
          fulfillment: "pickup",
          globalMinOrderCents: 0,
          deliveryZone: null,
        }),
      (err: unknown) =>
        err instanceof OrderValidationError && err.code === "quantity_invalid",
    );
  });

  it("rejects duplicate modifier option ids", () => {
    const catalog = new Map([["item-1", sampleItem()]]);
    assert.throws(
      () =>
        computePriceBreakdown({
          lines: [
            {
              menuItemId: "item-1",
              quantity: 1,
              modifiers: [{ optionId: "opt-1" }, { optionId: "opt-1" }],
            },
          ],
          catalog,
          fulfillment: "pickup",
          globalMinOrderCents: 0,
          deliveryZone: null,
        }),
      (err: unknown) =>
        err instanceof OrderValidationError && err.code === "modifier_duplicate",
    );
  });

  it("rejects missing required modifiers", () => {
    const catalog = new Map([["item-1", sampleItem()]]);
    assert.throws(
      () =>
        computePriceBreakdown({
          lines: [{ menuItemId: "item-1", quantity: 1, modifiers: [] }],
          catalog,
          fulfillment: "pickup",
          globalMinOrderCents: 0,
          deliveryZone: null,
        }),
      (err: unknown) => err instanceof OrderValidationError && err.code === "modifier_min",
    );
  });
});

describe("computeCheckoutBreakdown", () => {
  const catalog = new Map([
    ["item-1", sampleItem({ modifierGroups: [] })],
  ]);
  const lines: CartLineInput[] = [
    { menuItemId: "item-1", quantity: 2, modifiers: [] },
  ];
  const zone = {
    id: "z1",
    name: "Quint",
    postal_code: "54295",
    fee_cents: 250,
    min_order_cents: 1500,
    is_active: true,
  };

  it("shows Gesamt for delivery without zone (subtotal only)", () => {
    const result = computeCheckoutBreakdown({
      lines,
      catalog,
      fulfillment: "delivery",
      globalMinOrderCents: 1000,
      deliveryZone: null,
      customerPostalCode: "",
    });
    assert.ok(result);
    assert.equal(result.displayTotalCents, 2000);
    assert.equal(result.displayTotalHint, "(zzgl. Liefergebühr)");
    assert.equal(result.checkoutReady, false);
  });

  it("includes delivery fee when zone and PLZ match", () => {
    const result = computeCheckoutBreakdown({
      lines,
      catalog,
      fulfillment: "delivery",
      globalMinOrderCents: 1000,
      deliveryZone: zone,
      customerPostalCode: "54295",
    });
    assert.ok(result);
    assert.equal(result.totalCents, 2250);
    assert.equal(result.displayTotalCents, 2250);
    assert.equal(result.checkoutReady, true);
  });
});