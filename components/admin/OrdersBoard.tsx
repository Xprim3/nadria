"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  playAdminChime,
  playAdminConfirmChime,
} from "@/components/admin/admin-chime";
import {
  AdminOrderCard,
  AdminPrintReceipt,
} from "@/components/admin/AdminOrderCard";
import {
  AdminButton,
  AdminEmptyState,
  AdminFilterTabs,
  AdminPageHeader,
  AdminStatSplitValue,
  AdminStatStrip,
} from "@/components/admin/AdminUi";
import { IconExternal } from "@/components/admin/icons";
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
import { formatPriceCents } from "@/lib/format";
import type { AdminOrderRow } from "@/lib/ordering/admin-orders";
import { vatBreakdownFromLines } from "@/lib/ordering/pricing";
import { adminStatusGroup } from "@/lib/ordering/status";

type FilterId = "all" | "pending" | "active" | "completed";

export function OrdersBoard() {
  const [orders, setOrders] = useState<AdminOrderRow[]>([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [soundOn, setSoundOn] = useState(false);
  const [filter, setFilter] = useState<FilterId>("all");
  const chimeState = useRef(createPendingChimeState());
  const [printOrder, setPrintOrder] = useState<AdminOrderRow | null>(null);
  const [printSessionKey, setPrintSessionKey] = useState(0);
  const printSessionKeyRef = useRef(0);

  const openOrderPrint = useCallback((order: AdminOrderRow) => {
    printSessionKeyRef.current += 1;
    setPrintSessionKey(printSessionKeyRef.current);
    setPrintOrder(order);
  }, []);

  const dismissOrderPrint = useCallback(() => {
    setPrintOrder(null);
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

  const grouped = useMemo(() => {
    const pending: AdminOrderRow[] = [];
    const active: AdminOrderRow[] = [];
    const done: AdminOrderRow[] = [];
    for (const o of orders) {
      const g = adminStatusGroup(o.status);
      if (g === "pending") pending.push(o);
      else if (g === "active") active.push(o);
      else done.push(o);
    }
    return { pending, active, done, all: orders };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    switch (filter) {
      case "pending":
        return grouped.pending;
      case "active":
        return grouped.active;
      case "completed":
        return grouped.done;
      case "all":
        return grouped.all;
      default: {
        const _exhaustive: never = filter;
        return _exhaustive;
      }
    }
  }, [filter, grouped]);

  const summary = useMemo(() => {
    let subtotal = 0;
    let deliveryFees = 0;
    let cash = 0;
    let card = 0;
    let vat7 = 0;
    let vat19 = 0;
    for (const o of orders.filter((x) => x.status !== "cancelled")) {
      subtotal += o.subtotal_cents;
      deliveryFees += o.delivery_fee_cents;
      if (o.payment_method === "cash") cash += o.total_cents;
      else card += o.total_cents;
      const vat = vatBreakdownFromLines(
        o.items.map((item) => {
          const lineTotal = item.unit_price_cents * item.quantity;
          const rate = (item.vat_rate_snapshot === 19 ? 19 : 7) as 7 | 19;
          return {
            menuItemId: item.id,
            itemNumber: null,
            name: item.name_snapshot,
            vatRate: rate,
            quantity: item.quantity,
            note: null,
            unitBaseCents: item.unit_price_cents,
            modifiers: [],
            unitTotalCents: item.unit_price_cents,
            lineTotalCents: lineTotal,
          };
        }),
      );
      vat7 += vat[7];
      vat19 += vat[19];
    }
    return { subtotal, deliveryFees, cash, card, vat7, vat19 };
  }, [orders]);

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

  const tabs = [
    { id: "all", label: "All", count: orders.length },
    { id: "pending", label: "Pending", count: grouped.pending.length },
    { id: "active", label: "Active", count: grouped.active.length },
    { id: "completed", label: "Completed", count: grouped.done.length },
  ] as const;

  return (
    <div className="min-w-0 space-y-6">
      <AdminPageHeader
        title="Orders"
        description="Live board for incoming tickets. Refreshes every few seconds."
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
        <p className="text-sm text-[#57534e]">
          <span className="font-semibold tabular-nums text-[#78350f]">
            {pendingCount}
          </span>{" "}
          new {pendingCount === 1 ? "order needs" : "orders need"} confirmation.
        </p>
      ) : null}

      <AdminStatStrip
        items={[
          {
            label: "Today's orders",
            value: orders.length,
          },
          {
            label: "Subtotal",
            value: formatPriceCents(summary.subtotal),
            hint: `Delivery ${formatPriceCents(summary.deliveryFees)}`,
          },
          {
            label: "Cash / Card",
            wideOnMobile: true,
            mobileValueOnly: true,
            value: (
              <AdminStatSplitValue
                left={formatPriceCents(summary.cash)}
                right={formatPriceCents(summary.card)}
                leftLabel="Cash"
                rightLabel="Card"
              />
            ),
          },
          {
            label: "VAT 7% / 19%",
            wideOnMobile: true,
            mobileValueOnly: true,
            value: (
              <AdminStatSplitValue
                left={formatPriceCents(summary.vat7)}
                right={formatPriceCents(summary.vat19)}
                leftLabel="VAT 7%"
                rightLabel="VAT 19%"
              />
            ),
          },
        ]}
      />

      <AdminFilterTabs
        tabs={tabs.map((t) => ({ ...t }))}
        activeId={filter}
        onChange={(id) => setFilter(id as FilterId)}
      />

      {filteredOrders.length === 0 ? (
        <AdminEmptyState
          title="No orders in this view"
          description="Try another filter or wait for the next customer checkout."
        />
      ) : (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredOrders.map((o) => (
            <AdminOrderCard
              key={o.id}
              order={o}
              onPatch={patch}
              onPrint={openOrderPrint}
            />
          ))}
        </ul>
      )}

      {printOrder ? (
        <AdminPrintReceipt
          key={printSessionKey}
          order={printOrder}
          onClose={dismissOrderPrint}
        />
      ) : null}
    </div>
  );
}