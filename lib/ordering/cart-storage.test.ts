import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CART_STORAGE_KEY, emptyCart } from "@/components/ordering/cart-types";
import {
  CART_TTL_MS,
  createCartPersistGate,
  isCartExpired,
  parsePersistedCartPayload,
  readStoredCart,
  resetStoredCartAfterSuccessfulOrder,
  serializeCartForStorage,
  writeStoredCart,
} from "@/lib/ordering/cart-storage";
import { ACTIVE_ORDER_STORAGE_KEY } from "@/lib/ordering/active-order-storage";

function mockStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
    removeItem(key: string) {
      map.delete(key);
    },
    key(index: number) {
      return [...map.keys()][index] ?? null;
    },
  };
}

const sampleCart = {
  fulfillment: "pickup" as const,
  deliveryZoneId: "",
  lines: [
    {
      key: "item-1::",
      menuItemId: "item-1",
      quantity: 2,
      note: "",
      modifierOptionIds: [] as string[],
    },
  ],
};

describe("cart storage TTL", () => {
  it("fresh cart within 1 hour hydrates normally", () => {
    const storage = mockStorage();
    const now = 1_700_000_000_000;
    const updatedAt = now - CART_TTL_MS + 60_000;
    writeStoredCart(sampleCart, storage, updatedAt);
    const hydrated = readStoredCart(storage, now);
    assert.deepEqual(hydrated, sampleCart);
    assert.ok(storage.getItem(CART_STORAGE_KEY));
  });

  it("expired cart clears on read and returns empty", () => {
    const storage = mockStorage();
    const now = 2_000_000_000_000;
    const updatedAt = now - CART_TTL_MS - 1;
    writeStoredCart(sampleCart, storage, updatedAt);
    const hydrated = readStoredCart(storage, now);
    assert.equal(hydrated, null);
    assert.equal(storage.getItem(CART_STORAGE_KEY), null);
  });

  it("legacy payload without updatedAt is cleared safely", () => {
    const storage = mockStorage();
    storage.setItem(
      CART_STORAGE_KEY,
      JSON.stringify({
        fulfillment: "pickup",
        deliveryZoneId: "",
        lines: sampleCart.lines,
      }),
    );
    const hydrated = readStoredCart(storage);
    assert.equal(hydrated, null);
    assert.equal(storage.getItem(CART_STORAGE_KEY), null);
  });

  it("corrupt JSON is cleared safely without throwing", () => {
    const storage = mockStorage();
    storage.setItem(CART_STORAGE_KEY, "{not json");
    assert.doesNotThrow(() => {
      assert.equal(readStoredCart(storage), null);
    });
    assert.equal(storage.getItem(CART_STORAGE_KEY), null);
  });

  it("updating the cart refreshes updatedAt", () => {
    const t0 = 1_000_000;
    const t1 = t0 + 5_000;
    const serialized = serializeCartForStorage(sampleCart, t0);
    const payload = parsePersistedCartPayload(serialized);
    assert.ok(payload);
    assert.equal(payload.updatedAt, t0);

    const storage = mockStorage();
    writeStoredCart(sampleCart, storage, t1);
    const again = parsePersistedCartPayload(storage.getItem(CART_STORAGE_KEY));
    assert.ok(again);
    assert.equal(again.updatedAt, t1);
  });

  it("empty cart removes storage entry", () => {
    const storage = mockStorage();
    writeStoredCart(sampleCart, storage);
    writeStoredCart(
      { fulfillment: "pickup", deliveryZoneId: "", lines: [] },
      storage,
    );
    assert.equal(storage.getItem(CART_STORAGE_KEY), null);
  });

  it("isCartExpired boundary", () => {
    const updatedAt = 100;
    assert.equal(isCartExpired(updatedAt, updatedAt + CART_TTL_MS), false);
    assert.equal(isCartExpired(updatedAt, updatedAt + CART_TTL_MS + 1), true);
  });
});

function persistCartIfAllowed(
  gate: ReturnType<typeof createCartPersistGate>,
  cart: Parameters<typeof writeStoredCart>[0],
  storage: Storage,
  updatedAt?: number,
) {
  if (!gate.shouldPersistToStorage()) return;
  writeStoredCart(cart, storage, updatedAt);
}

function simulateStorefrontMount(storage: Storage, now: number) {
  const gate = createCartPersistGate();
  const initialEmpty = emptyCart();
  persistCartIfAllowed(gate, initialEmpty, storage, now);
  const hydrated = readStoredCart(storage, now);
  gate.completeStorageHydration();
  persistCartIfAllowed(gate, initialEmpty, storage, now);
  if (hydrated) {
    persistCartIfAllowed(gate, hydrated, storage, now);
  }
  return { gate, hydrated };
}

describe("resetStoredCartAfterSuccessfulOrder", () => {
  it("clears persisted cart and leaves active-order storage untouched", () => {
    const storage = mockStorage();
    const now = 1_700_000_000_000;
    writeStoredCart(sampleCart, storage, now);
    storage.setItem(
      ACTIVE_ORDER_STORAGE_KEY,
      JSON.stringify({
        token: "a".repeat(24),
        orderNumber: "A-100",
        savedAt: now,
      }),
    );

    const empty = resetStoredCartAfterSuccessfulOrder("pickup", storage);
    assert.equal(empty.lines.length, 0);
    assert.equal(readStoredCart(storage, now), null);
    assert.ok(storage.getItem(ACTIVE_ORDER_STORAGE_KEY));
  });

  it("failed checkout must not call reset — stale persist would restore cart", () => {
    const storage = mockStorage();
    const now = 1_700_000_000_000;
    writeStoredCart(sampleCart, storage, now);
    const gate = createCartPersistGate();
    gate.completeStorageHydration();
    gate.shouldPersistToStorage();

    persistCartIfAllowed(gate, sampleCart, storage, now);
    assert.deepEqual(readStoredCart(storage, now), sampleCart);

    const empty = resetStoredCartAfterSuccessfulOrder("pickup", storage);
    persistCartIfAllowed(gate, empty, storage, now);
    assert.equal(readStoredCart(storage, now), null);

    persistCartIfAllowed(gate, sampleCart, storage, now);
    assert.deepEqual(readStoredCart(storage, now), sampleCart);
  });
});

describe("storefront mount persistence regression", () => {
  it("fresh stored cart survives mount reload without write-effect wipe", () => {
    const storage = mockStorage();
    const now = 2_100_000_000_000;
    writeStoredCart(sampleCart, storage, now - 30 * 60 * 1000);

    const { hydrated } = simulateStorefrontMount(storage, now);
    assert.deepEqual(hydrated, sampleCart);
    assert.deepEqual(readStoredCart(storage, now), sampleCart);
  });

  it("strict mode remount does not wipe a fresh stored cart", () => {
    const storage = mockStorage();
    const now = 2_100_000_000_000;
    const updatedAt = now - 15 * 60 * 1000;
    writeStoredCart(sampleCart, storage, updatedAt);

    simulateStorefrontMount(storage, now);
    simulateStorefrontMount(storage, now);

    assert.deepEqual(readStoredCart(storage, now), sampleCart);
  });

  it("expired stored cart is cleared on hydrate read", () => {
    const storage = mockStorage();
    const now = 3_000_000_000_000;
    writeStoredCart(sampleCart, storage, now - CART_TTL_MS - 1);

    const gate = createCartPersistGate();
    persistCartIfAllowed(gate, emptyCart(), storage, now);
    const hydrated = readStoredCart(storage, now);
    gate.completeStorageHydration();
    persistCartIfAllowed(gate, emptyCart(), storage, now);

    assert.equal(hydrated, null);
    assert.equal(storage.getItem(CART_STORAGE_KEY), null);
  });
});