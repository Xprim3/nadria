"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  clearActiveOrder,
  getActiveOrderStorageSnapshotForSync,
  isStoredActiveOrderExpired,
  parseStoredActiveOrder,
  subscribeActiveOrderStorage,
} from "@/lib/ordering/active-order-storage";

const DISMISS_SESSION_PREFIX = "nadria:active-order-dismissed:";

function isDismissed(token: string): boolean {
  if (typeof window === "undefined" || !window.sessionStorage) return false;
  return window.sessionStorage.getItem(`${DISMISS_SESSION_PREFIX}${token}`) === "1";
}

function dismissForSession(token: string): void {
  if (typeof window === "undefined" || !window.sessionStorage) return;
  window.sessionStorage.setItem(`${DISMISS_SESSION_PREFIX}${token}`, "1");
}

export function ActiveOrderBanner({ className = "" }: { className?: string }) {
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

  if (
    !order ||
    dismissedToken === order.token ||
    isDismissed(order.token)
  ) {
    return null;
  }

  return (
    <div
      className={
        "flex min-w-0 items-center justify-center gap-2 px-4 py-2.5 " +
        "bg-red-950/95 text-amber-50 " +
        className
      }
      role="region"
      aria-label="Aktuelle Bestellung"
    >
      <p className="min-w-0 flex-1 text-center text-sm leading-snug sm:text-left">
        <Link
          href={`/bestellung/${order.token}`}
          className="font-semibold underline decoration-amber-200/80 underline-offset-2 hover:decoration-amber-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-100"
        >
          Aktuelle Bestellung {order.orderNumber} ansehen
        </Link>
      </p>
      <button
        type="button"
        onClick={() => {
          dismissForSession(order.token);
          setDismissedToken(order.token);
        }}
        className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg text-amber-100 transition hover:bg-red-900/80 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-100"
        aria-label="Hinweis ausblenden"
      >
        <span aria-hidden className="text-xl leading-none">
          ×
        </span>
      </button>
    </div>
  );
}