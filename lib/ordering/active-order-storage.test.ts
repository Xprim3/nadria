import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import {
  ACTIVE_ORDER_MAX_AGE_MS,
  ACTIVE_ORDER_STORAGE_KEY,
  getActiveOrderStorageSnapshotForSync,
  invalidateActiveOrderStorageSnapshotCache,
  isStoredActiveOrderExpired,
  parseStoredActiveOrder,
  shouldClearActiveOrderForStatus,
} from "@/lib/ordering/active-order-storage";

const VALID_TOKEN = "a".repeat(16);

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

function withMockWindow<T>(storage: Storage, run: () => T): T {
  const prev = (globalThis as { window?: Window }).window;
  const listeners = new Map<string, Set<EventListener>>();
  (globalThis as { window?: Window }).window = {
    localStorage: storage,
    addEventListener(type: string, listener: EventListener) {
      let set = listeners.get(type);
      if (!set) {
        set = new Set();
        listeners.set(type, set);
      }
      set.add(listener);
    },
    removeEventListener(type: string, listener: EventListener) {
      listeners.get(type)?.delete(listener);
    },
    dispatchEvent(event: Event) {
      for (const listener of listeners.get(event.type) ?? []) {
        listener(event);
      }
      return true;
    },
  } as Window;
  try {
    invalidateActiveOrderStorageSnapshotCache();
    return run();
  } finally {
    invalidateActiveOrderStorageSnapshotCache();
    (globalThis as { window?: Window }).window = prev;
  }
}

afterEach(() => {
  invalidateActiveOrderStorageSnapshotCache();
});

describe("active order storage helpers", () => {
  it("treats entries older than 24h as expired", () => {
    const savedAt = 1_000_000;
    const now = savedAt + ACTIVE_ORDER_MAX_AGE_MS + 1;
    assert.equal(isStoredActiveOrderExpired(savedAt, now), true);
    assert.equal(isStoredActiveOrderExpired(savedAt, savedAt + ACTIVE_ORDER_MAX_AGE_MS), false);
  });

  it("clears storage for terminal order statuses only", () => {
    assert.equal(shouldClearActiveOrderForStatus("completed"), true);
    assert.equal(shouldClearActiveOrderForStatus("cancelled"), true);
    assert.equal(shouldClearActiveOrderForStatus("preparing"), false);
    assert.equal(shouldClearActiveOrderForStatus("pending"), false);
  });

  it("parses valid, malformed, and expired active-order payloads", () => {
    const savedAt = Date.now();
    const valid = JSON.stringify({
      token: VALID_TOKEN,
      orderNumber: "A-42",
      savedAt,
    });
    const parsedValid = parseStoredActiveOrder(valid);
    assert.deepEqual(parsedValid, {
      token: VALID_TOKEN,
      orderNumber: "A-42",
      savedAt,
    });
    assert.equal(isStoredActiveOrderExpired(savedAt), false);
    assert.equal(
      isStoredActiveOrderExpired(savedAt, savedAt + ACTIVE_ORDER_MAX_AGE_MS + 1),
      true,
    );

    assert.equal(parseStoredActiveOrder("{not-json"), null);
    assert.equal(parseStoredActiveOrder(JSON.stringify({ token: "short" })), null);
    assert.equal(parseStoredActiveOrder(null), null);

    const expiredRaw = JSON.stringify({
      token: VALID_TOKEN,
      orderNumber: "A-99",
      savedAt: 1,
    });
    const expiredEntry = parseStoredActiveOrder(expiredRaw);
    assert.ok(expiredEntry);
    assert.equal(isStoredActiveOrderExpired(expiredEntry!.savedAt), true);
  });

  it("returns a referentially stable sync snapshot while storage is unchanged", () => {
    const storage = mockStorage();
    const payload = JSON.stringify({
      token: VALID_TOKEN,
      orderNumber: "A-100",
      savedAt: Date.now(),
    });
    storage.setItem(ACTIVE_ORDER_STORAGE_KEY, payload);

    withMockWindow(storage, () => {
      const first = getActiveOrderStorageSnapshotForSync();
      const second = getActiveOrderStorageSnapshotForSync();
      assert.equal(first, second);
      assert.equal(first, payload);
    });
  });
});