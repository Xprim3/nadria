"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  AdminOrderCard,
  AdminPrintReceipt,
} from "@/components/admin/AdminOrderCard";
import {
  playAdminChime,
  playAdminConfirmChime,
} from "@/components/admin/admin-chime";
import {
  AdminButton,
  AdminEmptyState,
} from "@/components/admin/AdminUi";
import { AdminFilterTabs } from "@/components/admin/ui/AdminFilterTabs";
import {
  createPendingChimeState,
  fetchAdminOrders,
  patchAdminOrder,
  processNewPendingForChime,
} from "@/lib/admin/admin-orders-poll";
import { formatRelativeSyncLabel } from "@/lib/admin/order-time";
import {
  filterPosOrdersForMobile,
  groupOrdersForPos,
  posActiveCount,
  type PosMobileFilter,
} from "@/lib/admin/pos-buckets";
import {
  readPosSoundEnabled,
  writePosSoundEnabled,
} from "@/lib/admin/pos-sound";
import type { AdminOrderRow } from "@/lib/ordering/admin-orders";

const POLL_MS = 6000;

const soundListeners = new Set<() => void>();

function subscribePosSound(callback: () => void) {
  soundListeners.add(callback);
  return () => {
    soundListeners.delete(callback);
  };
}

function notifyPosSoundChange() {
  for (const listener of soundListeners) {
    listener();
  }
}

function usePosSoundEnabled() {
  return useSyncExternalStore(
    subscribePosSound,
    () => readPosSoundEnabled(window.localStorage),
    () => false,
  );
}

function useFullscreenEnabled() {
  return useSyncExternalStore(
    () => () => {},
    () => document.fullscreenEnabled,
    () => false,
  );
}

export function PosBoard() {
  const [orders, setOrders] = useState<AdminOrderRow[]>([]);
  const [pendingCount, setPendingCount] = useState(0);
  const soundOn = usePosSoundEnabled();
  const fullscreenEnabled = useFullscreenEnabled();
  const [lastSynced, setLastSynced] = useState<Date | null>(null);
  const [pollError, setPollError] = useState(false);
  const [conflictNotice, setConflictNotice] = useState<string | null>(null);
  const [mobileFilter, setMobileFilter] = useState<PosMobileFilter>("all_active");
  const [completedOpen, setCompletedOpen] = useState(false);
  const [printOrder, setPrintOrder] = useState<AdminOrderRow | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const chimeState = useRef(createPendingChimeState());
  const pollPaused = useRef(false);

  useEffect(() => {
    const onFs = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const load = useCallback(async () => {
    const result = await fetchAdminOrders();
    if (!result.ok) {
      setPollError(true);
      return;
    }
    setPollError(false);
    setOrders(result.data.orders);
    setPendingCount(result.data.pendingCount);
    setLastSynced(new Date());
    processNewPendingForChime(
      result.data.orders,
      chimeState.current,
      soundOn,
      playAdminChime,
    );
  }, [soundOn]);

  useEffect(() => {
    const tick = () => {
      if (pollPaused.current) return;
      void load();
    };
    const onVisibility = () => {
      pollPaused.current = document.visibilityState === "hidden";
      if (!pollPaused.current) void load();
    };
    document.addEventListener("visibilitychange", onVisibility);
    pollPaused.current = document.visibilityState === "hidden";
    const boot = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, POLL_MS);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.clearTimeout(boot);
      window.clearInterval(id);
    };
  }, [load]);

  const buckets = useMemo(() => groupOrdersForPos(orders), [orders]);

  const mobileOrders = useMemo(
    () => filterPosOrdersForMobile(buckets, mobileFilter),
    [buckets, mobileFilter],
  );

  const patch = async (id: string, body: Record<string, unknown>) => {
    const result = await patchAdminOrder(id, body);
    if (!result.ok && result.conflict) {
      setConflictNotice(
        "This order was updated elsewhere. The board has been refreshed.",
      );
      await load();
      window.setTimeout(() => setConflictNotice(null), 8000);
      return;
    }
    await load();
  };

  const toggleSound = () => {
    const next = !soundOn;
    writePosSoundEnabled(window.localStorage, next);
    notifyPosSoundChange();
    if (next) void playAdminConfirmChime();
  };

  const toggleFullscreen = async () => {
    if (!document.fullscreenEnabled) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // Fullscreen denied
    }
  };

  const mobileTabs = [
    {
      id: "all_active",
      label: "All Active",
      count: posActiveCount(buckets),
    },
    { id: "pending", label: "Pending", count: buckets.pending.length },
    { id: "in_kitchen", label: "In Kitchen", count: buckets.inKitchen.length },
    { id: "ready", label: "Ready", count: buckets.readyDelivery.length },
    {
      id: "completed",
      label: "Completed",
      count: buckets.completedCancelledToday.length,
    },
  ];

  const syncLabel = lastSynced
    ? formatRelativeSyncLabel(lastSynced, nowMs)
    : "Waiting for first sync";

  return (
    <div className="flex min-h-svh min-w-0 flex-col bg-[#f8f7f5] text-[#1c1917]">
      <header className="sticky top-0 z-30 border-b border-[#e7e5e4] bg-[#f8f7f5]/95 px-3 py-3 backdrop-blur-sm sm:px-4">
        <div className="mx-auto flex max-w-[1920px] flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 flex-wrap items-center gap-2 sm:gap-3">
            <h1 className="text-lg font-semibold tracking-tight sm:text-xl">
              Live Order POS
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-600" />
              </span>
              Live
            </span>
            {pendingCount > 0 ? (
              <span className="rounded-full bg-[#6e1919] px-2.5 py-1 text-xs font-semibold tabular-nums text-white">
                {pendingCount} pending
              </span>
            ) : null}
            <p className="w-full text-xs text-[#57534e] sm:w-auto sm:text-sm">
              {syncLabel}
              {lastSynced ? (
                <span className="hidden tabular-nums sm:inline">
                  {" "}
                  ({lastSynced.toLocaleString("en-GB", {
                    timeZone: "Europe/Berlin",
                    timeStyle: "short",
                  })}{" "}
                  Berlin)
                </span>
              ) : null}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <AdminButton variant="secondary" onClick={toggleSound}>
              Sound {soundOn ? "On" : "Off"}
            </AdminButton>
            <AdminButton variant="secondary" onClick={() => void load()}>
              Refresh
            </AdminButton>
            {fullscreenEnabled ? (
              <AdminButton variant="secondary" onClick={() => void toggleFullscreen()}>
                {fullscreen ? "Exit fullscreen" : "Fullscreen"}
              </AdminButton>
            ) : null}
            <Link
              href="/admin/orders"
              className="inline-flex min-h-[44px] items-center rounded-xl px-4 text-sm font-semibold text-[#6e1919] underline-offset-2 hover:underline sm:min-h-[38px]"
            >
              Admin
            </Link>
          </div>
        </div>
        {pollError ? (
          <p className="mx-auto mt-2 max-w-[1920px] text-sm text-[#9f1239]">
            Could not reach the server. Retrying automatically.
          </p>
        ) : null}
        {conflictNotice ? (
          <p className="mx-auto mt-2 max-w-[1920px] text-sm font-medium text-[#78350f]">
            {conflictNotice}
          </p>
        ) : null}
      </header>

      <main className="min-w-0 flex-1 px-3 py-4 sm:px-4">
        <div className="mx-auto max-w-[1920px] min-w-0 space-y-4">
          <div className="xl:hidden">
            <AdminFilterTabs
              className="sticky top-[calc(var(--pos-bar,5.5rem))] z-20 -mx-1 bg-[#f8f7f5]/95 px-1 py-2 backdrop-blur-sm"
              tabs={mobileTabs}
              activeId={mobileFilter}
              onChange={(id) => setMobileFilter(id as PosMobileFilter)}
            />
            {mobileOrders.length === 0 ? (
              <AdminEmptyState
                title="No orders in this view"
                description="New tickets appear here as customers check out."
              />
            ) : (
              <ul className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                {mobileOrders.map((o) => (
                  <AdminOrderCard
                    key={o.id}
                    order={o}
                    onPatch={patch}
                    onPrint={setPrintOrder}
                    placedDisplay="elapsed"
                    nowMs={nowMs}
                  />
                ))}
              </ul>
            )}
          </div>

          <div className="hidden min-w-0 xl:grid xl:grid-cols-3 xl:gap-4">
            <PosColumn
              title="Incoming"
              subtitle="Pending"
              count={buckets.pending.length}
              highlight={buckets.pending.length > 0}
              emptyTitle="No pending orders"
              orders={buckets.pending}
              onPatch={patch}
              onPrint={setPrintOrder}
              nowMs={nowMs}
            />
            <PosColumn
              title="In Kitchen"
              subtitle="Confirmed and preparing"
              count={buckets.inKitchen.length}
              emptyTitle="Kitchen clear"
              orders={buckets.inKitchen}
              onPatch={patch}
              onPrint={setPrintOrder}
              nowMs={nowMs}
            />
            <PosColumn
              title="Ready and delivery"
              subtitle="Pickup ready or on the way"
              count={buckets.readyDelivery.length}
              emptyTitle="Nothing waiting handoff"
              orders={buckets.readyDelivery}
              onPatch={patch}
              onPrint={setPrintOrder}
              nowMs={nowMs}
            />
          </div>

          <div className="hidden xl:block">
            <CompletedToggle
              open={completedOpen}
              onToggle={() => setCompletedOpen((v) => !v)}
              count={buckets.completedCancelledToday.length}
            >
              {buckets.completedCancelledToday.length === 0 ? (
                <AdminEmptyState
                  title="No completed or cancelled orders today"
                  description="Finished tickets for today show up here."
                />
              ) : (
                <ul className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {buckets.completedCancelledToday.map((o) => (
                    <AdminOrderCard
                      key={o.id}
                      order={o}
                      onPatch={patch}
                      onPrint={setPrintOrder}
                      placedDisplay="elapsed"
                      nowMs={nowMs}
                    />
                  ))}
                </ul>
              )}
            </CompletedToggle>
          </div>
        </div>
      </main>

      {printOrder ? (
        <AdminPrintReceipt order={printOrder} onClose={() => setPrintOrder(null)} />
      ) : null}
    </div>
  );
}

function PosColumn({
  title,
  subtitle,
  count,
  highlight,
  emptyTitle,
  orders,
  onPatch,
  onPrint,
  nowMs,
}: {
  title: string;
  subtitle: string;
  count: number;
  highlight?: boolean;
  emptyTitle: string;
  orders: AdminOrderRow[];
  onPatch: (id: string, body: Record<string, unknown>) => Promise<void>;
  onPrint: (o: AdminOrderRow) => void;
  nowMs: number;
}) {
  return (
    <section className="flex min-w-0 flex-col gap-3">
      <PosColumnHeader
        title={title}
        subtitle={subtitle}
        count={count}
        highlight={highlight}
      />
      {orders.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[#e7e5e4] bg-white/60 px-4 py-8 text-center text-sm text-[#57534e]">
          {emptyTitle}
        </p>
      ) : (
        <ul className="flex min-w-0 flex-col gap-4">
          {orders.map((o) => (
            <AdminOrderCard
              key={o.id}
              order={o}
              onPatch={onPatch}
              onPrint={onPrint}
              placedDisplay="elapsed"
              nowMs={nowMs}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

function PosColumnHeader({
  title,
  subtitle,
  count,
  highlight,
}: {
  title: string;
  subtitle: string;
  count: number;
  highlight?: boolean;
}) {
  return (
    <div
      className={[
        "rounded-xl border px-4 py-3",
        highlight
          ? "border-[#6e1919]/30 bg-[#fdf2f2]"
          : "border-[#e7e5e4] bg-white",
      ].join(" ")}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-base font-semibold text-[#1c1917]">{title}</p>
          <p className="text-xs text-[#57534e]">{subtitle}</p>
        </div>
        <span
          className={[
            "shrink-0 rounded-full px-2.5 py-1 text-sm font-semibold tabular-nums",
            highlight ? "bg-[#6e1919] text-white" : "bg-stone-100 text-stone-800",
          ].join(" ")}
        >
          {count}
        </span>
      </div>
    </div>
  );
}

function CompletedToggle({
  open,
  onToggle,
  count,
  children,
}: {
  open: boolean;
  onToggle: () => void;
  count: number;
  children: ReactNode;
}) {
  return (
    <section className="border-t border-[#e7e5e4] pt-4">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full min-h-[44px] items-center justify-between gap-3 rounded-xl border border-[#e7e5e4] bg-white px-4 py-3 text-left text-sm font-semibold text-[#1c1917] touch-manipulation hover:bg-stone-50"
      >
        <span>Completed and cancelled today ({count})</span>
        <span className="text-xs font-medium text-[#57534e]">
          {open ? "Hide" : "Show"}
        </span>
      </button>
      {open ? children : null}
    </section>
  );
}