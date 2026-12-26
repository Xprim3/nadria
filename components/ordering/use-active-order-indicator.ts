"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  evaluateActiveOrderStatusResponse,
  shouldShowActiveOrderPill,
} from "@/lib/ordering/active-order-pill";
import {
  clearActiveOrder,
  getActiveOrderStorageSnapshotForSync,
  isStoredActiveOrderExpired,
  parseStoredActiveOrder,
  subscribeActiveOrderStorage,
} from "@/lib/ordering/active-order-storage";
import type { StoredActiveOrder } from "@/lib/ordering/active-order-storage";
import type { OrderStatus } from "@/lib/ordering/types";

const DISMISS_SESSION_PREFIX = "nadria:active-order-dismissed:";
export const ACTIVE_ORDER_STATUS_POLL_MS = 45_000;

function readSessionDismissed(token: string): boolean {
  if (typeof window === "undefined" || !window.sessionStorage) return false;
  return window.sessionStorage.getItem(`${DISMISS_SESSION_PREFIX}${token}`) === "1";
}

/**
 * Client-only active-order state for header indicators (SSR snapshot is always null).
 */
export function useActiveOrderIndicator(): {
  visible: boolean;
  order: StoredActiveOrder | null;
} {
  const pathname = usePathname() ?? "/";
  const raw = useSyncExternalStore(
    subscribeActiveOrderStorage,
    getActiveOrderStorageSnapshotForSync,
    () => null,
  );

  const order = useMemo(() => {
    const entry = parseStoredActiveOrder(raw);
    if (!entry || isStoredActiveOrderExpired(entry.savedAt)) {
      return null;
    }
    return entry;
  }, [raw]);

  useEffect(() => {
    if (!raw) return;
    const entry = parseStoredActiveOrder(raw);
    if (!entry) return;
    if (isStoredActiveOrderExpired(entry.savedAt)) {
      clearActiveOrder();
    }
  }, [raw]);

  const [dismissedToken, setDismissedToken] = useState<string | null>(null);
  const sessionDismissed = order ? readSessionDismissed(order.token) : false;

  const visible = shouldShowActiveOrderPill({
    pathname,
    order,
    sessionDismissed,
    reactDismissedToken: dismissedToken,
  });

  const syncOrderStatus = useCallback(async (token: string) => {
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(token)}`, {
        cache: "no-store",
      });
      let body: { status?: OrderStatus; expired?: boolean } | null = null;
      try {
        body = (await res.json()) as { status?: OrderStatus; expired?: boolean };
      } catch {
        body = null;
      }
      const verdict = evaluateActiveOrderStatusResponse(res.status, body);
      if (verdict.action === "clear") {
        clearActiveOrder();
      }
    } catch {
      // Keep indicator on transient network errors; tracking page will reconcile.
    }
  }, []);

  useEffect(() => {
    if (!visible || !order) return;
    let cancelled = false;
    const token = order.token;

    const run = () => {
      if (!cancelled) void syncOrderStatus(token);
    };

    run();
    const id = window.setInterval(run, ACTIVE_ORDER_STATUS_POLL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [visible, order, syncOrderStatus]);

  return { visible, order };
}