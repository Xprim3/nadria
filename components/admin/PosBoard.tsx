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
import { AdminOrderDetailModal } from "@/components/admin/AdminOrderDetailModal";
import {
  playAdminChime,
  playAdminConfirmChime,
} from "@/components/admin/admin-chime";
import {
  AdminButton,
  AdminEmptyState,
} from "@/components/admin/AdminUi";
import {
  IconArrowsExpand,
  IconBellAlert,
  IconDashboard,
  IconRefresh,
} from "@/components/admin/icons";
import { AdminFilterTabs } from "@/components/admin/ui/AdminFilterTabs";
import { adminButtonClass } from "@/components/admin/ui/AdminButton";
import {
  createPendingChimeState,
  fetchAdminOrders,
  patchAdminOrder,
  processNewPendingForChime,
} from "@/lib/admin/admin-orders-poll";
import {
  getPosNotificationPermissionSnapshot,
  notifyPosNewPendingOrders,
  requestPosNotificationPermission,
  subscribePosNotificationPermission,
  type PosNotificationPermission,
} from "@/lib/admin/pos-notifications";
import {
  POS_PENDING_REMINDER_MS,
  shouldPlayPendingReminderChime,
  shouldSkipReminderBecausePollJustChimed,
} from "@/lib/admin/pos-pending-reminder";
import {
  formatPosDocumentTitle,
  POS_BASE_DOCUMENT_TITLE,
} from "@/lib/admin/pos-tab-title";
import {
  orderForPrintAfterAccept,
  shouldPromptPrintAfterSuccessfulPatch,
} from "@/lib/admin/admin-order-patch-print";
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
import { buildAdminOrderActiveDisplayNumberById } from "@/lib/admin/admin-order-sequential";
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
  const alertsOn = usePosSoundEnabled();
  const fullscreenEnabled = useFullscreenEnabled();
  const [lastSynced, setLastSynced] = useState<Date | null>(null);
  const [pollError, setPollError] = useState(false);
  const [conflictNotice, setConflictNotice] = useState<string | null>(null);
  const [mobileFilter, setMobileFilter] = useState<PosMobileFilter>("all_active");
  const [completedOpen, setCompletedOpen] = useState(false);
  const [printOrder, setPrintOrder] = useState<AdminOrderRow | null>(null);
  const [printSessionKey, setPrintSessionKey] = useState(0);
  const printSessionKeyRef = useRef(0);
  const [detailOrderId, setDetailOrderId] = useState<string | null>(null);

  const openOrderPrint = useCallback((order: AdminOrderRow) => {
    printSessionKeyRef.current += 1;
    setPrintSessionKey(printSessionKeyRef.current);
    setPrintOrder(order);
  }, []);

  const [fullscreen, setFullscreen] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const chimeState = useRef(createPendingChimeState());
  const inFlight = useRef(false);
  const lastChimePlayedAtRef = useRef<number | null>(null);
  const notificationPermission = useSyncExternalStore(
    subscribePosNotificationPermission,
    getPosNotificationPermissionSnapshot,
    (): PosNotificationPermission => "unsupported",
  );
  const notificationsSupported = notificationPermission !== "unsupported";

  useEffect(() => {
    const onFs = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const noteChimePlayed = useCallback(() => {
    lastChimePlayedAtRef.current = Date.now();
  }, []);

  const load = useCallback(async () => {
    if (inFlight.current) {
      return null;
    }
    inFlight.current = true;
    try {
      const result = await fetchAdminOrders();
      if (!result.ok) {
        setPollError(true);
        return null;
      }
      setPollError(false);
      setOrders(result.data.orders);
      setPendingCount(result.data.pendingCount);
      setLastSynced(new Date());
      const newlyArrived = processNewPendingForChime(
        result.data.orders,
        chimeState.current,
        alertsOn,
        () => {
          noteChimePlayed();
          void playAdminChime();
        },
      );
      if (newlyArrived.length > 0) {
        notifyPosNewPendingOrders(newlyArrived, { alertsEnabled: alertsOn });
      }
      return result.data.orders;
    } finally {
      inFlight.current = false;
    }
  }, [alertsOn, noteChimePlayed]);

  useEffect(() => {
    const tick = () => {
      void load();
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void load();
      }
    };
    const onFocus = () => {
      void load();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("focus", onFocus);
    const boot = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, POLL_MS);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("focus", onFocus);
      window.clearTimeout(boot);
      window.clearInterval(id);
    };
  }, [load]);

  useEffect(() => {
    document.title = formatPosDocumentTitle(pendingCount);
    return () => {
      document.title = POS_BASE_DOCUMENT_TITLE;
    };
  }, [pendingCount]);

  const buckets = useMemo(() => groupOrdersForPos(orders), [orders]);

  const activeDisplayNumberById = useMemo(
    () => buildAdminOrderActiveDisplayNumberById(orders),
    [orders],
  );

  const detailOrder = useMemo(
    () => orders.find((order) => order.id === detailOrderId) ?? null,
    [detailOrderId, orders],
  );

  useEffect(() => {
    if (!alertsOn || buckets.pending.length === 0) {
      return;
    }
    const tickReminder = () => {
      const nowMs = Date.now();
      if (
        shouldSkipReminderBecausePollJustChimed({
          nowMs,
          lastChimePlayedAtMs: lastChimePlayedAtRef.current,
        })
      ) {
        return;
      }
      if (
        !shouldPlayPendingReminderChime({
          soundOn: alertsOn,
          pendingCount: buckets.pending.length,
          nowMs,
          lastChimePlayedAtMs: lastChimePlayedAtRef.current,
        })
      ) {
        return;
      }
      noteChimePlayed();
      void playAdminChime();
    };
    const id = window.setInterval(tickReminder, POS_PENDING_REMINDER_MS);
    return () => window.clearInterval(id);
  }, [alertsOn, buckets.pending.length, noteChimePlayed]);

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
    if (!result.ok) {
      await load();
      return;
    }
    const refreshed = await load();
    if (
      refreshed &&
      shouldPromptPrintAfterSuccessfulPatch(body, result)
    ) {
      const accepted = orderForPrintAfterAccept(refreshed, id);
      if (accepted) openOrderPrint(accepted);
    }
  };

  const toggleAlerts = () => {
    const next = !alertsOn;
    writePosSoundEnabled(window.localStorage, next);
    notifyPosSoundChange();
    if (!next) {
      return;
    }
    void playAdminConfirmChime();
    if (notificationsSupported && notificationPermission === "default") {
      void requestPosNotificationPermission();
    }
  };

  const alertsTooltip =
    alertsOn && notificationPermission === "denied"
      ? "Browser blocked desktop popups. Sound alerts stay on. Enable notifications for this site in browser settings."
      : undefined;

  const alertsDesktopLabel = alertsOn ? "Alerts On" : "Alerts Off";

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

  const berlinTime =
    lastSynced != null
      ? lastSynced.toLocaleString("en-GB", {
          timeZone: "Europe/Berlin",
          timeStyle: "short",
        })
      : null;

  const mobileGridClass = fullscreenEnabled ? "grid-cols-4" : "grid-cols-3";

  return (
    <div className="flex min-h-svh min-w-0 flex-col bg-[#f8f7f5] text-[#1c1917]">
      <header className="sticky top-0 z-30 border-b border-[#e7e5e4] bg-[#f8f7f5]/95 backdrop-blur-sm">
        <div className="mx-auto max-w-[1920px] px-2 py-2 sm:px-4 sm:py-3">
          <div className="flex flex-col gap-2 sm:hidden">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <h1 className="truncate text-base font-semibold tracking-tight">
                  Live Order POS
                </h1>
                <PosLivePill compact />
              </div>
              {pendingCount > 0 ? (
                <span className="shrink-0 rounded-full bg-[#6e1919] px-2 py-0.5 text-[11px] font-semibold tabular-nums text-white">
                  {pendingCount}
                </span>
              ) : null}
            </div>
            <div className={["grid gap-1", mobileGridClass].join(" ")}>
              <PosCompactTool
                active={alertsOn}
                label={alertsTooltip ?? `${alertsDesktopLabel}. Turn order sound and desktop alerts on or off.`}
                caption="Alerts"
                onClick={toggleAlerts}
              >
                <IconBellAlert className="h-4 w-4" />
              </PosCompactTool>
              <PosCompactTool
                label="Refresh orders"
                caption="Refresh"
                onClick={() => void load()}
              >
                <IconRefresh className="h-4 w-4" />
              </PosCompactTool>
              {fullscreenEnabled ? (
                <PosCompactTool
                  label={fullscreen ? "Exit fullscreen" : "Enter fullscreen"}
                  caption={fullscreen ? "Exit" : "Full"}
                  onClick={() => void toggleFullscreen()}
                >
                  <IconArrowsExpand className="h-4 w-4" />
                </PosCompactTool>
              ) : null}
              <Link
                href="/admin/orders"
                className={adminButtonClass(
                  "secondary",
                  "min-h-[44px] flex-col gap-0.5 px-1 py-1.5 text-[10px] font-semibold leading-tight",
                )}
              >
                <IconDashboard className="h-4 w-4" />
                Admin
              </Link>
            </div>
            <p className="truncate text-[11px] text-[#57534e]">{syncLabel}</p>
          </div>

          <div className="hidden flex-col gap-3 sm:flex lg:flex-row lg:items-center lg:justify-between">
            <div className="flex min-w-0 flex-wrap items-center gap-2 sm:gap-3">
              <h1 className="text-lg font-semibold tracking-tight sm:text-xl">
                Live Order POS
              </h1>
              <PosLivePill />
              {pendingCount > 0 ? (
                <span className="rounded-full bg-[#6e1919] px-2.5 py-1 text-xs font-semibold tabular-nums text-white">
                  {pendingCount} pending
                </span>
              ) : null}
              <p className="w-full text-xs text-[#57534e] lg:w-auto lg:text-sm">
                {syncLabel}
                {berlinTime ? (
                  <span className="tabular-nums"> ({berlinTime} Berlin)</span>
                ) : null}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <AdminButton
                variant={alertsOn ? "primary" : "secondary"}
                title={alertsTooltip}
                onClick={toggleAlerts}
              >
                {alertsDesktopLabel}
              </AdminButton>
              <AdminButton variant="secondary" onClick={() => void load()}>
                Refresh
              </AdminButton>
              {fullscreenEnabled ? (
                <AdminButton
                  variant="secondary"
                  onClick={() => void toggleFullscreen()}
                >
                  {fullscreen ? "Exit fullscreen" : "Fullscreen"}
                </AdminButton>
              ) : null}
              <Link
                href="/admin/orders"
                className={adminButtonClass("secondary")}
              >
                Admin
              </Link>
            </div>
          </div>

          {pollError ? (
            <p className="mt-2 text-sm text-[#9f1239]">
              Could not reach the server. Retrying automatically.
            </p>
          ) : null}
          {conflictNotice ? (
            <p className="mt-2 text-sm font-medium text-[#78350f]">
              {conflictNotice}
            </p>
          ) : null}

          <div className="mt-2 border-t border-[#e7e5e4] pt-2 xl:hidden">
            <AdminFilterTabs
              className="gap-1.5 [&_button]:min-h-10 [&_button]:min-w-[calc(33.333%-0.375rem)] [&_button]:px-2 [&_button]:text-xs sm:[&_button]:min-h-[38px] sm:[&_button]:min-w-0 sm:[&_button]:flex-none sm:[&_button]:px-4 sm:[&_button]:text-sm"
              tabs={mobileTabs}
              activeId={mobileFilter}
              onChange={(id) => setMobileFilter(id as PosMobileFilter)}
            />
          </div>
        </div>
      </header>

      <main className="min-w-0 flex-1 px-3 py-4 sm:px-4">
        <div className="mx-auto max-w-[1920px] min-w-0 space-y-4">
          <div className="xl:hidden">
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
                    displayNumber={activeDisplayNumberById.get(o.id) ?? null}
                    onPatch={patch}
                    onPrint={openOrderPrint}
                    onOpenDetail={() => setDetailOrderId(o.id)}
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
              activeDisplayNumberById={activeDisplayNumberById}
              onPatch={patch}
              onPrint={openOrderPrint}
              onOpenDetail={setDetailOrderId}
              nowMs={nowMs}
            />
            <PosColumn
              title="In Kitchen"
              subtitle="Confirmed and preparing"
              count={buckets.inKitchen.length}
              emptyTitle="Kitchen clear"
              orders={buckets.inKitchen}
              activeDisplayNumberById={activeDisplayNumberById}
              onPatch={patch}
              onPrint={openOrderPrint}
              onOpenDetail={setDetailOrderId}
              nowMs={nowMs}
            />
            <PosColumn
              title="Ready and delivery"
              subtitle="Pickup ready or on the way"
              count={buckets.readyDelivery.length}
              emptyTitle="Nothing waiting handoff"
              orders={buckets.readyDelivery}
              activeDisplayNumberById={activeDisplayNumberById}
              onPatch={patch}
              onPrint={openOrderPrint}
              onOpenDetail={setDetailOrderId}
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
                      displayNumber={activeDisplayNumberById.get(o.id) ?? null}
                      onPatch={patch}
                      onPrint={openOrderPrint}
                      onOpenDetail={() => setDetailOrderId(o.id)}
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
        <AdminPrintReceipt order={printOrder} printSessionKey={printSessionKey} />
      ) : null}

      <AdminOrderDetailModal
        order={detailOrder}
        open={detailOrderId != null}
        onClose={() => setDetailOrderId(null)}
        onPatch={patch}
        onPrint={openOrderPrint}
        placedDisplay="elapsed"
        nowMs={nowMs}
        displayNumber={
          detailOrder ? (activeDisplayNumberById.get(detailOrder.id) ?? null) : undefined
        }
      />
    </div>
  );
}

function PosLivePill({ compact }: { compact?: boolean }) {
  return (
    <span
      className={[
        "inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 font-semibold text-emerald-800 ring-1 ring-emerald-200",
        compact ? "px-2 py-0.5 text-[10px]" : "gap-1.5 px-2.5 py-1 text-xs",
      ].join(" ")}
    >
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-600" />
      </span>
      Live
    </span>
  );
}

function PosCompactTool({
  label,
  caption,
  onClick,
  children,
  disabled,
  active,
}: {
  label: string;
  caption: string;
  onClick: () => void;
  children: ReactNode;
  disabled?: boolean;
  active?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={adminButtonClass(
        active ? "primary" : "secondary",
        "min-h-[44px] flex-col gap-0.5 px-1 py-1.5 text-[10px] font-semibold leading-tight",
      )}
    >
      {children}
      {caption}
    </button>
  );
}

function PosColumn({
  title,
  subtitle,
  count,
  highlight,
  emptyTitle,
  orders,
  activeDisplayNumberById,
  onPatch,
  onPrint,
  onOpenDetail,
  nowMs,
}: {
  title: string;
  subtitle: string;
  count: number;
  highlight?: boolean;
  emptyTitle: string;
  orders: AdminOrderRow[];
  activeDisplayNumberById: Map<string, number>;
  onPatch: (id: string, body: Record<string, unknown>) => Promise<void>;
  onPrint: (o: AdminOrderRow) => void;
  onOpenDetail: (id: string) => void;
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
              displayNumber={activeDisplayNumberById.get(o.id) ?? null}
              onPatch={onPatch}
              onPrint={onPrint}
              onOpenDetail={() => onOpenDetail(o.id)}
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