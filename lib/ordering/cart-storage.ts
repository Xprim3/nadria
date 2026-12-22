import {
  CART_STORAGE_KEY,
  emptyCart,
  type StoredCart,
  type StoredCartLine,
} from "@/components/ordering/cart-types";
import type { FulfillmentType } from "@/lib/ordering/types";

/** Inactivity TTL for persisted storefront cart (Denis can adjust here). */
export const CART_TTL_MS = 60 * 60 * 1000;

export type PersistedCartPayload = StoredCart & {
  updatedAt: number;
};

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function isFulfillmentType(value: unknown): value is FulfillmentType {
  return value === "pickup" || value === "delivery";
}

function parseCartLine(value: unknown): StoredCartLine | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Partial<StoredCartLine>;
  if (
    typeof row.key !== "string" ||
    typeof row.menuItemId !== "string" ||
    typeof row.quantity !== "number" ||
    !Number.isFinite(row.quantity) ||
    typeof row.note !== "string" ||
    !Array.isArray(row.modifierOptionIds) ||
    !row.modifierOptionIds.every((id) => typeof id === "string")
  ) {
    return null;
  }
  return {
    key: row.key,
    menuItemId: row.menuItemId,
    quantity: row.quantity,
    note: row.note,
    modifierOptionIds: row.modifierOptionIds,
  };
}

export function parsePersistedCartPayload(raw: string | null): PersistedCartPayload | null {
  if (!raw) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== "object") return null;
  const record = parsed as Record<string, unknown>;
  if (
    typeof record.updatedAt !== "number" ||
    !Number.isFinite(record.updatedAt) ||
    !isFulfillmentType(record.fulfillment) ||
    typeof record.deliveryZoneId !== "string" ||
    !Array.isArray(record.lines)
  ) {
    return null;
  }
  const lines: StoredCartLine[] = [];
  for (const line of record.lines) {
    const parsedLine = parseCartLine(line);
    if (!parsedLine) return null;
    lines.push(parsedLine);
  }
  return {
    fulfillment: record.fulfillment,
    deliveryZoneId: record.deliveryZoneId,
    lines,
    updatedAt: record.updatedAt,
  };
}

export function isCartExpired(
  updatedAt: number,
  now: number = Date.now(),
): boolean {
  return now - updatedAt > CART_TTL_MS;
}

export function cartFromPersistedPayload(
  payload: PersistedCartPayload,
): StoredCart {
  return {
    fulfillment: payload.fulfillment,
    deliveryZoneId: payload.deliveryZoneId,
    lines: payload.lines,
  };
}

export function serializeCartForStorage(
  cart: StoredCart,
  updatedAt: number = Date.now(),
): string {
  const payload: PersistedCartPayload = { ...cart, updatedAt };
  return JSON.stringify(payload);
}

export function isCartEmpty(cart: StoredCart): boolean {
  return cart.lines.length === 0;
}

export function readStoredCart(
  storage: Pick<Storage, "getItem" | "removeItem"> | null = isBrowser()
    ? window.localStorage
    : null,
  now: number = Date.now(),
): StoredCart | null {
  if (!storage) return null;
  let raw: string | null;
  try {
    raw = storage.getItem(CART_STORAGE_KEY);
  } catch {
    return null;
  }
  const payload = parsePersistedCartPayload(raw);
  if (!payload) {
    if (raw !== null) {
      try {
        storage.removeItem(CART_STORAGE_KEY);
      } catch {
        // ignore
      }
    }
    return null;
  }
  if (isCartExpired(payload.updatedAt, now)) {
    try {
      storage.removeItem(CART_STORAGE_KEY);
    } catch {
      // ignore
    }
    return null;
  }
  return cartFromPersistedPayload(payload);
}

export function writeStoredCart(
  cart: StoredCart,
  storage: Pick<Storage, "setItem" | "removeItem"> | null = isBrowser()
    ? window.localStorage
    : null,
  updatedAt: number = Date.now(),
): void {
  if (!storage) return;
  try {
    if (isCartEmpty(cart)) {
      storage.removeItem(CART_STORAGE_KEY);
      return;
    }
    storage.setItem(CART_STORAGE_KEY, serializeCartForStorage(cart, updatedAt));
  } catch {
    // ignore quota / private mode
  }
}

export function clearStoredCart(
  storage: Pick<Storage, "removeItem"> | null = isBrowser()
    ? window.localStorage
    : null,
): void {
  if (!storage) return;
  try {
    storage.removeItem(CART_STORAGE_KEY);
  } catch {
    // ignore
  }
}

/**
 * Synchronously wipe persisted cart after a successful order.
 * Returns the empty cart snapshot callers should apply to React state so the
 * persist effect cannot rewrite stale lines back to `localStorage`.
 */
export function resetStoredCartAfterSuccessfulOrder(
  fulfillment: FulfillmentType = "pickup",
  storage: Pick<Storage, "removeItem"> | null = isBrowser()
    ? window.localStorage
    : null,
): StoredCart {
  const empty = emptyCart(fulfillment);
  clearStoredCart(storage);
  return empty;
}

/**
 * Gates `writeStoredCart` until synchronous storage hydration finishes and skips
 * the first persist tick (initial empty React state / Strict Mode remount).
 */
export type CartPersistGate = {
  completeStorageHydration: () => void;
  shouldPersistToStorage: () => boolean;
};

export function createCartPersistGate(): CartPersistGate {
  let storageHydrated = false;
  let suppressNextPersist = false;

  return {
    completeStorageHydration() {
      storageHydrated = true;
      suppressNextPersist = true;
    },
    shouldPersistToStorage() {
      if (!storageHydrated) return false;
      if (suppressNextPersist) {
        suppressNextPersist = false;
        return false;
      }
      return true;
    },
  };
}