import { isTerminalOrderStatus } from "@/lib/ordering/tracking-lifecycle";
import type { OrderStatus } from "@/lib/ordering/types";

export const ACTIVE_ORDER_STORAGE_KEY = "nadria:active-order";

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

function parseStored(raw: string | null): StoredActiveOrder | null {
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

export function readActiveOrderRaw(): StoredActiveOrder | null {
  if (!isBrowser()) return null;
  const entry = parseStored(window.localStorage.getItem(ACTIVE_ORDER_STORAGE_KEY));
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
}

export function clearActiveOrder(): void {
  if (!isBrowser()) return;
  window.localStorage.removeItem(ACTIVE_ORDER_STORAGE_KEY);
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