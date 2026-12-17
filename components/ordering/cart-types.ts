import type { FulfillmentType } from "@/lib/ordering/types";

export type StoredCartLine = {
  key: string;
  menuItemId: string;
  quantity: number;
  note: string;
  modifierOptionIds: string[];
};

export type StoredCart = {
  fulfillment: FulfillmentType;
  deliveryZoneId: string;
  lines: StoredCartLine[];
};

export const CART_STORAGE_KEY = "adria-order-cart-v1";

export function emptyCart(fulfillment: FulfillmentType = "pickup"): StoredCart {
  return { fulfillment, deliveryZoneId: "", lines: [] };
}

export function lineKey(menuItemId: string, modifierOptionIds: string[], note: string) {
  const mods = [...modifierOptionIds].sort().join(",");
  return `${menuItemId}:${mods}:${note.trim()}`;
}