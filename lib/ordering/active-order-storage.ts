import { isTerminalOrderStatus } from "@/lib/ordering/tracking-lifecycle";
import type { OrderStatus } from "@/lib/ordering/types";

export const ACTIVE_ORDER_STORAGE_KEY = "nadria:active-order";

/** Dispatched on same-tab writes to `nadria:active-order`. */
export const ACTIVE_ORDER_STORAGE_EVENT = "nadria:active-order-storage";

/** Matches public tracking link TTL for GDPR-aligned browser memory. */
export const ACTIVE_ORDER_MAX_AGE_MS = 24 * 60 * 60 * 1000;

export type StoredActiveOrder = {
  token: string;
  orderNumber: string;
  savedAt: number;
};

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function parseStoredActiveOrder(raw: string | null): StoredActiveOrder | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<StoredActiveOrder>;
    if (
      typeof parsed.token !== "string" ||
      parsed.token.length < 16 ||
      typeof parsed.orderNumber !== "string" ||
      typeof parsed.savedAt !== "number"
    ) {
      return null;
    }
    return {
      token: parsed.token,
      orderNumber: parsed.orderNumber,
      savedAt: parsed.savedAt,
    };
  } catch {
    return null;
  }
}

export function isStoredActiveOrderExpired(
  savedAt: number,
  now: number = Date.now(),
): boolean {
  return now - savedAt > ACTIVE_ORDER_MAX_AGE_MS;
}

export function readActiveOrderStorageSnapshot(
  storage: Pick<Storage, "getItem"> | null = isBrowser() ? window.localStorage : null,
): string | null {
  if (!storage) return null;
  try {
    return storage.getItem(ACTIVE_ORDER_STORAGE_KEY);
  } catch {
    return null;
  }
}

let cachedSyncRaw: string | null | undefined;
let cachedSyncSnapshot: string | null = null;

export function invalidateActiveOrderStorageSnapshotCache(): void {
  cachedSyncRaw = undefined;
  cachedSyncSnapshot = null;
}

/** Referentially stable snapshot for `useSyncExternalStore` while raw storage is unchanged. */
export function getActiveOrderStorageSnapshotForSync(): string | null {
  if (!isBrowser()) return null;
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(ACTIVE_ORDER_STORAGE_KEY);
  } catch {
    invalidateActiveOrderStorageSnapshotCache();
    return null;
  }
  if (raw === cachedSyncRaw) {
    return cachedSyncSnapshot;
  }
  cachedSyncRaw = raw;
  cachedSyncSnapshot = raw;
  return cachedSyncSnapshot;
}

export function subscribeActiveOrderStorage(onStoreChange: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === ACTIVE_ORDER_STORAGE_KEY || event.key === null) {
      invalidateActiveOrderStorageSnapshotCache();
      onStoreChange();
    }
  };
  const onSameTab = () => {
    invalidateActiveOrderStorageSnapshotCache();
    onStoreChange();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(ACTIVE_ORDER_STORAGE_EVENT, onSameTab);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(ACTIVE_ORDER_STORAGE_EVENT, onSameTab);
  };
}

function notifyActiveOrderStorageChange(): void {
  invalidateActiveOrderStorageSnapshotCache();
  if (isBrowser()) {
    window.dispatchEvent(new Event(ACTIVE_ORDER_STORAGE_EVENT));
  }
}

export function readActiveOrderRaw(): StoredActiveOrder | null {
  const entry = parseStoredActiveOrder(readActiveOrderStorageSnapshot());
  if (!entry) return null;
  if (isStoredActiveOrderExpired(entry.savedAt)) {
    clearActiveOrder();
    return null;
  }
  return entry;
}

export function saveActiveOrder(input: {
  token: string;
  orderNumber: string;
  savedAt?: number;
}): void {
  if (!isBrowser()) return;
  const payload: StoredActiveOrder = {
    token: input.token,
    orderNumber: input.orderNumber,
    savedAt: input.savedAt ?? Date.now(),
  };
  window.localStorage.setItem(ACTIVE_ORDER_STORAGE_KEY, JSON.stringify(payload));
  notifyActiveOrderStorageChange();
}

export function clearActiveOrder(): void {
  if (!isBrowser()) return;
  window.localStorage.removeItem(ACTIVE_ORDER_STORAGE_KEY);
  notifyActiveOrderStorageChange();
}

export function clearActiveOrderIfMatches(token: string): void {
  const current = readActiveOrderRaw();
  if (current?.token === token) {
    clearActiveOrder();
  }
}

export function shouldClearActiveOrderForStatus(status: OrderStatus): boolean {
  return isTerminalOrderStatus(status);
}