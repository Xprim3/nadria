"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  playAdminChime,
  playAdminConfirmChime,
} from "@/components/admin/admin-chime";
import {
  ADMIN_ORDER_DESKTOP_ROW_GRID,
  AdminOrderCard,
  AdminPrintReceipt,
} from "@/components/admin/AdminOrderCard";
import { AdminOrderDetailModal } from "@/components/admin/AdminOrderDetailModal";
import {
  AdminButton,
  AdminEmptyState,
  AdminFilterTabs,
  AdminPageHeader,
} from "@/components/admin/AdminUi";
import { IconDelivery, IconExternal, IconPickup } from "@/components/admin/icons";
import { adminButtonClass } from "@/components/admin/ui/AdminButton";
import {
  createPendingChimeState,
  fetchAdminOrders,
  patchAdminOrder,
  processNewPendingForChime,
} from "@/lib/admin/admin-orders-poll";
import {
  orderForPrintAfterAccept,
  shouldPromptPrintAfterSuccessfulPatch,
} from "@/lib/admin/admin-order-patch-print";
import type { AdminOrderRow } from "@/lib/ordering/admin-orders";
import {
  adminOrdersBoardActiveCount,
  filterAdminOrdersBoardByStatus,
  partitionAdminOrdersBoardByStatus,
} from "@/lib/admin/admin-orders-board-filter";
import { buildAdminOrderActiveDisplayNumberById } from "@/lib/admin/admin-order-sequential";

type FilterId = "all" | "pending" | "active" | "completed";
type FulfillmentFilter = "all" | "pickup" | "delivery";

export function OrdersBoard() {
  const [orders, setOrders] = useState<AdminOrderRow[]>([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [soundOn, setSoundOn] = useState(false);
  const [filter, setFilter] = useState<FilterId>("all");
  const [fulfillment, setFulfillment] = useState<FulfillmentFilter>("all");
  const [scheduledOnly, setScheduledOnly] = useState(false);
  const chimeState = useRef(createPendingChimeState());
  const [printOrder, setPrintOrder] = useState<AdminOrderRow | null>(null);
  const [printSessionKey, setPrintSessionKey] = useState(0);
  const printSessionKeyRef = useRef(0);
  const [detailOrderId, setDetailOrderId] = useState<string | null>(null);

  const openOrderPrint = useCallback((order: AdminOrderRow) => {
    printSessionKeyRef.current += 1;
    setPrintSessionKey(printSessionKeyRef.current);
    setPrintOrder(order);
  }, []);

  const load = useCallback(async () => {
    const result = await fetchAdminOrders();
    if (!result.ok) return null;
    setOrders(result.data.orders);
    setPendingCount(result.data.pendingCount);
    processNewPendingForChime(
      result.data.orders,
      chimeState.current,
      soundOn,
      playAdminChime,
    );
    return result.data.orders;
  }, [soundOn]);

  useEffect(() => {
    const tick = () => void load();
    const boot = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 6000);
    return () => {
      window.clearTimeout(boot);
      window.clearInterval(id);
    };
  }, [load]);

  const fulfillmentScoped = useMemo(() => {
    switch (fulfillment) {
      case "all":
        return orders;
      case "pickup":
      case "delivery":
        return orders.filter((order) => order.fulfillment_type === fulfillment);
      default: {
        const _exhaustive: never = fulfillment;
        return _exhaustive;
      }
    }
  }, [fulfillment, orders]);

  const statusScoped = useMemo(
    () => filterAdminOrdersBoardByStatus(orders, filter),
    [filter, orders],
  );

  const grouped = useMemo(
    () => partitionAdminOrdersBoardByStatus(fulfillmentScoped),
    [fulfillmentScoped],
  );

  const statusFilteredOrders = useMemo(
    () => filterAdminOrdersBoardByStatus(fulfillmentScoped, filter),
    [filter, fulfillmentScoped],
  );

  const filteredOrders = useMemo(() => {
    if (!scheduledOnly) return statusFilteredOrders;
    return statusFilteredOrders.filter((order) => order.requested_time_type !== "asap");
  }, [scheduledOnly, statusFilteredOrders]);

  const activeDisplayNumberById = useMemo(
    () => buildAdminOrderActiveDisplayNumberById(orders),
    [orders],
  );

  const scheduledCount = statusFilteredOrders.filter(
    (order) => order.requested_time_type !== "asap",
  ).length;

  const pickupCount = statusScoped.filter((order) => order.fulfillment_type === "pickup").length;
  const deliveryCount = statusScoped.filter((order) => order.fulfillment_type === "delivery").length;

  const patch = async (id: string, body: Record<string, unknown>) => {
    const result = await patchAdminOrder(id, body);
    if (!result.ok && result.conflict) {
      await load();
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

  const exportCsv = () => {
    const header =
      "order_number,status,fulfillment,customer_name,phone,total_cents,payment_method,created_at";
    const lines = orders.map((o) =>
      [
        o.order_number,
        o.status,
        o.fulfillment_type,
        JSON.stringify(o.customer_name),
        o.customer_phone,
        o.total_cents,
        o.payment_method,
        o.created_at,
      ].join(","),
    );
    const csv = [header, ...lines].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const detailOrder = useMemo(
    () => orders.find((order) => order.id === detailOrderId) ?? null,
    [detailOrderId, orders],
  );

  const tabs = [
    { id: "all", label: "All", count: grouped.allActive.length },
    { id: "pending", label: "Pending", count: grouped.pending.length },
    { id: "active", label: "Ongoing", count: grouped.active.length },
    { id: "completed", label: "Completed", count: grouped.done.length },
  ] as const;

  return (
    <div className="min-w-0 space-y-3 md:space-y-6">
      <div className="hidden space-y-6 md:block">
      <AdminPageHeader
        title="Order POS"
        description="Incoming pickup and delivery orders. Accept, prepare, and finish each ticket here."
      >
        <Link
          href="/admin/pos"
          target="_blank"
          rel="noopener noreferrer"
          className={adminButtonClass("primary")}
        >
          <IconExternal className="h-4 w-4" />
          Open Live POS
        </Link>
        <AdminButton
          variant="secondary"
          onClick={() =>
            setSoundOn((v) => {
              const next = !v;
              if (next) void playAdminConfirmChime();
              return next;
            })
          }
        >
          Sound {soundOn ? "On" : "Off"}
        </AdminButton>
        <AdminButton variant="secondary" onClick={exportCsv}>
          Export CSV
        </AdminButton>
      </AdminPageHeader>

      {pendingCount > 0 ? (
        <p className="text-sm text-ink-muted">
          <span className="font-semibold text-status-warning-text admin-tabular">
            {pendingCount}
          </span>{" "}
          new {pendingCount === 1 ? "order needs" : "orders need"} confirmation.
        </p>
      ) : null}
      </div>

      <div className="flex gap-2 md:hidden">
        <Link
          href="/admin/pos"
          target="_blank"
          rel="noopener noreferrer"
          className={adminButtonClass("primary", "min-w-0 flex-1")}
        >
          <IconExternal className="h-4 w-4" />
          Open Live POS
        </Link>
        <AdminButton
          variant="secondary"
          size="sm"
          className="shrink-0"
          onClick={() =>
            setSoundOn((v) => {
              const next = !v;
              if (next) void playAdminConfirmChime();
              return next;
            })
          }
        >
          {soundOn ? "Sound on" : "Sound"}
        </AdminButton>
      </div>

      <div className="grid grid-cols-2 gap-2 md:hidden">
        {(
          [
            { id: "pickup", label: "Pickup", count: pickupCount, Icon: IconPickup },
            { id: "delivery", label: "Delivery", count: deliveryCount, Icon: IconDelivery },
          ] as const
        ).map((tab) => {
          const active = fulfillment === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              aria-pressed={active}
              onClick={() => setFulfillment(active ? "all" : tab.id)}
              className={[
                "relative flex min-h-[4.5rem] flex-col items-center justify-center gap-1 rounded-xl border bg-surface px-2 py-3 text-sm font-semibold touch-manipulation",
                active
                  ? "border-admin-accent text-admin-accent"
                  : "border-border text-ink",
              ].join(" ")}
            >
              <span
                className={[
                  "absolute right-2 top-2 inline-flex min-w-5 items-center justify-center rounded-pill px-1.5 text-xs font-semibold tabular-nums",
                  active ? "bg-admin-accent text-surface" : "bg-surface-muted text-ink-muted",
                ].join(" ")}
              >
                {tab.count}
              </span>
              <tab.Icon className="h-6 w-6" />
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="md:hidden">
        <div
          className="flex flex-wrap items-center gap-1.5 sm:gap-2"
          role="tablist"
          aria-label="Order status"
        >
          {tabs.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(tab.id)}
                className={[
                  "inline-flex min-h-11 shrink-0 items-center gap-1 rounded-pill px-2.5 text-xs font-semibold touch-manipulation sm:min-h-9 sm:gap-1.5 sm:px-3 sm:text-sm",
                  active
                    ? "bg-admin-accent-soft text-admin-accent ring-1 ring-admin-accent"
                    : "bg-surface text-ink-muted ring-1 ring-border",
                ].join(" ")}
              >
                {tab.label}
                {tab.id === "pending" && tab.count > 0 ? (
                  <span className="inline-flex min-w-5 items-center justify-center rounded-pill bg-status-warning-bg px-1.5 text-xs font-semibold tabular-nums text-status-warning-text">
                    {tab.count}
                  </span>
                ) : tab.count > 0 && tab.id !== "all" ? (
                  <span className="tabular-nums">{tab.count}</span>
                ) : null}
              </button>
            );
          })}
          <span
            className="hidden h-6 w-px shrink-0 bg-ink-subtle/50 sm:block"
            aria-hidden
          />
          <button
            type="button"
            aria-pressed={scheduledOnly}
            onClick={() => setScheduledOnly((value) => !value)}
            className={[
              "inline-flex min-h-11 shrink-0 items-center gap-1 rounded-pill px-2.5 text-xs font-semibold touch-manipulation sm:min-h-9 sm:gap-1.5 sm:px-3 sm:text-sm",
              scheduledOnly
                ? "bg-admin-accent-soft text-admin-accent ring-1 ring-admin-accent"
                : "bg-surface text-ink-muted ring-1 ring-border",
            ].join(" ")}
          >
            Scheduled
            <span className="tabular-nums">{scheduledCount}</span>
          </button>
        </div>
      </div>

      <div className="hidden flex-wrap gap-3 md:flex" role="tablist" aria-label="Fulfillment">
        {(
          [
            {
              id: "all",
              label: "All orders",
              count: adminOrdersBoardActiveCount(orders),
              Icon: null,
            },
            { id: "pickup", label: "Pickup", count: pickupCount, Icon: IconPickup },
            { id: "delivery", label: "Delivery", count: deliveryCount, Icon: IconDelivery },
          ] as const
        ).map((tab) => {
          const active = fulfillment === tab.id;
          const Icon = tab.Icon;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFulfillment(tab.id)}
              className={[
                "inline-flex min-h-12 items-center gap-2.5 rounded-xl border px-5 text-base font-semibold touch-manipulation",
                active
                  ? "border-admin-accent bg-admin-accent text-surface"
                  : "border-border bg-surface text-ink hover:bg-surface-muted",
              ].join(" ")}
            >
              {Icon ? <Icon className="h-5 w-5" /> : null}
              {tab.label}
              {tab.id === "all" ? null : (
                <span
                  className={[
                    "rounded-pill px-2 py-0.5 text-sm font-semibold tabular-nums",
                    active ? "bg-surface/20 text-surface" : "bg-surface-muted text-ink-muted",
                  ].join(" ")}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="hidden flex-wrap items-center gap-2 md:flex">
        <AdminFilterTabs
          tabs={tabs.map((t) =>
            t.id === "all" ? { id: t.id, label: t.label } : { ...t },
          )}
          activeId={filter}
          onChange={(id) => setFilter(id as FilterId)}
        />
        <span className="mx-1 h-7 w-px shrink-0 bg-ink-subtle/50" aria-hidden />
        <button
          type="button"
          aria-pressed={scheduledOnly}
          onClick={() => setScheduledOnly((value) => !value)}
          className={[
            "inline-flex min-h-9 items-center gap-1.5 rounded-pill px-3 text-sm font-semibold touch-manipulation sm:min-h-[38px] sm:px-4",
            scheduledOnly
              ? "bg-admin-accent text-surface"
              : "bg-surface text-ink-muted ring-1 ring-border hover:bg-surface-muted",
          ].join(" ")}
        >
          Scheduled
          <span
            className={[
              "rounded-pill px-2 py-0.5 text-xs font-semibold tabular-nums",
              scheduledOnly ? "bg-surface/20 text-surface" : "bg-surface-muted text-ink-muted",
            ].join(" ")}
          >
            {scheduledCount}
          </span>
        </button>
      </div>

      {filteredOrders.length === 0 ? (
        <AdminEmptyState
          title="No orders in this view"
          description="Try another filter or wait for the next customer checkout."
        />
      ) : (
        <div className="xl:overflow-x-auto xl:rounded-xl xl:border xl:border-border xl:bg-surface">
          <div
            className={[
              "hidden min-w-[940px] border-b border-border bg-surface-muted px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-ink-muted",
              ADMIN_ORDER_DESKTOP_ROW_GRID,
            ].join(" ")}
            aria-hidden
          >
            <span className="text-left">Date</span>
            <span className="text-left">Status</span>
            <span className="text-left">Total</span>
            <span className="text-left">Client</span>
            <span aria-hidden />
          </div>
          <ul className="space-y-2 xl:min-w-[940px] xl:space-y-0">
            {filteredOrders.map((o) => (
              <AdminOrderCard
                key={o.id}
                order={o}
                variant="row"
                displayNumber={activeDisplayNumberById.get(o.id) ?? null}
                onPatch={patch}
                onPrint={openOrderPrint}
                onOpenDetail={() => setDetailOrderId(o.id)}
              />
            ))}
          </ul>
        </div>
      )}

      {printOrder ? (
        <AdminPrintReceipt order={printOrder} printSessionKey={printSessionKey} />
      ) : null}

      <AdminOrderDetailModal
        order={detailOrder}
        open={detailOrderId != null}
        onClose={() => setDetailOrderId(null)}
        onPatch={patch}
        onPrint={openOrderPrint}
        displayNumber={
          detailOrder
            ? (activeDisplayNumberById.get(detailOrder.id) ?? null)
            : undefined
        }
      />
    </div>
  );
}