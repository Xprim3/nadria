"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { IconPickup } from "@/components/ordering/ordering-icons";
import {
  activeOrderPillPositionVariant,
  activeOrderTrackingHref,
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
import type { OrderStatus } from "@/lib/ordering/types";

const DISMISS_SESSION_PREFIX = "nadria:active-order-dismissed:";
const STATUS_POLL_MS = 45_000;

/** Static Tailwind literals in this file so production CSS emits `bottom-*`. */
const PILL_BOTTOM_HOME = "bottom-40 sm:bottom-24";
const PILL_BOTTOM_BESTELLEN = "bottom-24 lg:bottom-6";
const PILL_BOTTOM_DEFAULT = "bottom-5 sm:bottom-6";

function pillBottomClass(pathname: string): string {
  switch (activeOrderPillPositionVariant(pathname)) {
    case "home":
      return PILL_BOTTOM_HOME;
    case "bestellen":
      return PILL_BOTTOM_BESTELLEN;
    default:
      return PILL_BOTTOM_DEFAULT;
  }
}

function readSessionDismissed(token: string): boolean {
  if (typeof window === "undefined" || !window.sessionStorage) return false;
  return window.sessionStorage.getItem(`${DISMISS_SESSION_PREFIX}${token}`) === "1";
}

function dismissForSession(token: string): void {
  if (typeof window === "undefined" || !window.sessionStorage) return;
  window.sessionStorage.setItem(`${DISMISS_SESSION_PREFIX}${token}`, "1");
}

/**
 * Compact floating pill for an in-progress guest order (replaces the old top header bar).
 */
export function ActiveOrderPill({ className = "" }: { className?: string }) {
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
      // Keep pill visible on transient network errors; tracking page will reconcile.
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
    const id = window.setInterval(run, STATUS_POLL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [visible, order, syncOrderStatus]);

  if (!visible || !order) {
    return null;
  }

  const href = activeOrderTrackingHref(order.token);
  const positionClass = pillBottomClass(pathname);

  return (
    <div
      className={`pointer-events-none fixed right-3 z-[45] max-w-[min(100vw-1.5rem,20rem)] sm:right-5 ${positionClass} ${className}`}
      role="region"
      aria-label="Aktuelle Bestellung"
    >
      <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-amber-200/35 bg-stone-950/92 py-1.5 pl-2 pr-1.5 text-amber-50 shadow-[0_16px_40px_rgba(12,10,9,0.45)] ring-1 ring-amber-100/10 backdrop-blur-md">
        <Link
          href={href}
          className="flex min-w-0 flex-1 items-center gap-2 rounded-full py-1.5 pl-1 pr-2 touch-manipulation transition hover:bg-white/6 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-100"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-red-900/90 text-amber-50">
            <IconPickup className="h-5 w-5" aria-hidden />
          </span>
          <span className="min-w-0 text-left leading-tight">
            <span className="block truncate text-xs font-medium text-amber-100/85">
              Aktuelle Bestellung
            </span>
            <span className="block truncate text-sm font-semibold tracking-tight">
              {order.orderNumber}
            </span>
          </span>
        </Link>
        <button
          type="button"
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            dismissForSession(order.token);
            setDismissedToken(order.token);
          }}
          className="inline-flex h-9 w-9 shrink-0 touch-manipulation items-center justify-center rounded-full text-amber-100/90 transition hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-100"
          aria-label="Hinweis ausblenden"
        >
          <span aria-hidden className="text-lg leading-none">
            ×
          </span>
        </button>
      </div>
    </div>
  );
}

/** @deprecated Use `ActiveOrderPill`; kept for existing imports. */
export const ActiveOrderBanner = ActiveOrderPill;