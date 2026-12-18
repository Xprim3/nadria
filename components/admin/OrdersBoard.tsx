"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { formatPriceCents } from "@/lib/format";
import { adminStatusGroup, adminStatusLabel } from "@/lib/ordering/status";
import { vatBreakdownFromLines } from "@/lib/ordering/pricing";
import {
  playAdminChime,
  playAdminConfirmChime,
} from "@/components/admin/admin-chime";
import type { AdminOrderRow } from "@/lib/ordering/admin-orders";

type ApiResponse = { orders: AdminOrderRow[]; pendingCount: number };

export function OrdersBoard() {
  const [orders, setOrders] = useState<AdminOrderRow[]>([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [soundOn, setSoundOn] = useState(false);
  const seenPending = useRef<Set<string>>(new Set());
  const pendingBootstrapped = useRef(false);
  const [printOrder, setPrintOrder] = useState<AdminOrderRow | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/orders", { cache: "no-store" });
    if (!res.ok) return;
    const json = (await res.json()) as ApiResponse;
    setOrders(json.orders);
    setPendingCount(json.pendingCount);

    for (const o of json.orders) {
      if (o.status !== "pending") continue;
      if (seenPending.current.has(o.id)) continue;
      seenPending.current.add(o.id);
      if (pendingBootstrapped.current && soundOn) {
        void playAdminChime();
      }
    }
    pendingBootstrapped.current = true;
  }, [soundOn]);

  useEffect(() => {
    const tick = () => {
      void load();
    };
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
    return { pending, active, done };
  }, [orders]);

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
    await fetch(`/api/admin/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    await load();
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

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-zinc-600">
          Today&apos;s orders ·{" "}
          <span className="font-semibold text-zinc-900">{orders.length}</span>
          {pendingCount > 0 ? (
            <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-950">
              {pendingCount} new
            </span>
          ) : null}
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() =>
              setSoundOn((v) => {
                const next = !v;
                if (next) void playAdminConfirmChime();
                return next;
              })
            }
            className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm font-medium"
          >
            Sound {soundOn ? "On" : "Off"}
          </button>
          <button
            type="button"
            onClick={exportCsv}
            className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm font-medium"
          >
            Export CSV
          </button>
        </div>
      </div>

      <section className="rounded-2xl border border-zinc-200 bg-white p-4 text-sm">
        <h2 className="font-semibold text-zinc-900">Daily summary</h2>
        <dl className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <dt className="text-zinc-500">Subtotal</dt>
            <dd>{formatPriceCents(summary.subtotal)}</dd>
          </div>
          <div>
            <dt className="text-zinc-500">Delivery fees</dt>
            <dd>{formatPriceCents(summary.deliveryFees)}</dd>
          </div>
          <div>
            <dt className="text-zinc-500">Cash</dt>
            <dd>{formatPriceCents(summary.cash)}</dd>
          </div>
          <div>
            <dt className="text-zinc-500">Card</dt>
            <dd>{formatPriceCents(summary.card)}</dd>
          </div>
          <div>
            <dt className="text-zinc-500">VAT 7%</dt>
            <dd>{formatPriceCents(summary.vat7)}</dd>
          </div>
          <div>
            <dt className="text-zinc-500">VAT 19%</dt>
            <dd>{formatPriceCents(summary.vat19)}</dd>
          </div>
        </dl>
      </section>

      <OrderGroup title="New / Pending" orders={grouped.pending} onPatch={patch} onPrint={setPrintOrder} />
      <OrderGroup title="Active" orders={grouped.active} onPatch={patch} onPrint={setPrintOrder} />
      <OrderGroup title="Completed / Cancelled today" orders={grouped.done} onPatch={patch} onPrint={setPrintOrder} />

      {printOrder ? (
        <PrintReceipt order={printOrder} onClose={() => setPrintOrder(null)} />
      ) : null}
    </div>
  );
}

function OrderGroup({
  title,
  orders,
  onPatch,
  onPrint,
}: {
  title: string;
  orders: AdminOrderRow[];
  onPatch: (id: string, body: Record<string, unknown>) => Promise<void>;
  onPrint: (o: AdminOrderRow) => void;
}) {
  if (orders.length === 0) return null;
  return (
    <section>
      <h2 className="text-lg font-semibold text-zinc-900">{title}</h2>
      <ul className="mt-3 space-y-4">
        {orders.map((o) => (
          <OrderCard key={o.id} order={o} onPatch={onPatch} onPrint={onPrint} />
        ))}
      </ul>
    </section>
  );
}

function OrderCard({
  order: o,
  onPatch,
  onPrint,
}: {
  order: AdminOrderRow;
  onPatch: (id: string, body: Record<string, unknown>) => Promise<void>;
  onPrint: (o: AdminOrderRow) => void;
}) {
  const placed = new Date(o.created_at).toLocaleString("de-DE", {
    timeZone: "Europe/Berlin",
  });
  const fulfillmentLabel = o.fulfillment_type === "pickup" ? "Pickup" : "Delivery";
  const timeLabel =
    o.requested_time_type === "asap"
      ? "ASAP"
      : o.requested_for
        ? new Date(o.requested_for).toLocaleString("de-DE", {
            timeZone: "Europe/Berlin",
          })
        : "Scheduled";

  return (
    <li className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-semibold text-zinc-900">{o.order_number}</p>
          <p className="text-xs text-zinc-500">{placed}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="rounded-full bg-zinc-100 px-2 py-1 text-xs font-medium">
            {fulfillmentLabel}
          </span>
          <span className="rounded-full bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-900">
            {adminStatusLabel(o.status)}
          </span>
        </div>
      </div>
      <p className="mt-2 text-sm text-zinc-700">
        <span className="font-medium">{o.customer_name}</span> ·{" "}
        <a href={`tel:${o.customer_phone}`} className="text-emerald-800 underline">
          {o.customer_phone}
        </a>
      </p>
      <p className="text-sm text-zinc-600">
        {timeLabel} · {o.payment_method === "cash" ? "Cash" : "Card"} ·{" "}
        {formatPriceCents(o.total_cents)}
      </p>
      {o.fulfillment_type === "delivery" ? (
        <p className="mt-1 text-sm text-zinc-600">
          {o.delivery_street} {o.delivery_house_number}, {o.delivery_postal_code}{" "}
          {o.delivery_city}
          {o.delivery_zone_name ? ` (${o.delivery_zone_name})` : ""}
        </p>
      ) : null}
      <ul className="mt-3 space-y-1 border-t border-zinc-100 pt-3 text-sm text-zinc-700">
        {o.items.map((item) => (
          <li key={item.id}>
            {item.quantity}× {item.name_snapshot}
            {item.modifiers.map((m) => (
              <span key={m.option_name_snapshot} className="text-zinc-500">
                {" "}
                + {m.option_name_snapshot}
              </span>
            ))}
          </li>
        ))}
      </ul>
      {o.customer_notes ? (
        <p className="mt-2 text-sm text-zinc-600">Note: {o.customer_notes}</p>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-2">
        {o.status === "pending" ? (
          <>
            {[20, 30, 45, 60].map((min) => (
              <button
                key={min}
                type="button"
                onClick={() => onPatch(o.id, { action: "accept", estimatedMinutes: min })}
                className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
              >
                Accept {min}m
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                const reason = window.prompt("Rejection reason?");
                if (reason) onPatch(o.id, { action: "reject", rejectionReason: reason });
              }}
              className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white"
            >
              Reject
            </button>
          </>
        ) : null}
        {o.status === "confirmed" ? (
          <button
            type="button"
            onClick={() => onPatch(o.id, { action: "advance", target: "preparing" })}
            className="rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-white"
          >
            Preparing
          </button>
        ) : null}
        {o.status === "preparing" ? (
          <button
            type="button"
            onClick={() => onPatch(o.id, { action: "advance", target: "ready" })}
            className="rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-white"
          >
            {o.fulfillment_type === "delivery" ? "Out for delivery" : "Ready"}
          </button>
        ) : null}
        {o.status === "ready" || o.status === "out_for_delivery" ? (
          <button
            type="button"
            onClick={() => onPatch(o.id, { action: "advance", target: "complete" })}
            className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white"
          >
            Completed
          </button>
        ) : null}
        <button
          type="button"
          onClick={() => onPrint(o)}
          className="rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium"
        >
          Print 80mm
        </button>
      </div>
    </li>
  );
}

function PrintReceipt({ order, onClose }: { order: AdminOrderRow; onClose: () => void }) {
  useEffect(() => {
    window.print();
  }, []);
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 print:relative print:bg-white print:p-0"
      role="dialog"
    >
      <div className="max-h-[90vh] w-full max-w-sm overflow-y-auto rounded-xl bg-white p-4 text-sm shadow-xl print:max-h-none print:shadow-none">
        <style>{`@media print { body * { visibility: hidden; } #thermal-receipt, #thermal-receipt * { visibility: visible; } #thermal-receipt { position:absolute; left:0; top:0; width:80mm; } }`}</style>
        <div id="thermal-receipt" className="font-mono text-xs">
          <p className="text-center font-bold">Pizzeria Adria</p>
          <p className="text-center">{order.order_number}</p>
          <p>{new Date(order.created_at).toLocaleString("de-DE")}</p>
          <hr className="my-2 border-dashed" />
          {order.items.map((item) => (
            <div key={item.id} className="mb-1">
              <p>
                {item.quantity} {item.name_snapshot}
              </p>
              {item.modifiers.map((m) => (
                <p key={m.option_name_snapshot} className="pl-2">
                  + {m.option_name_snapshot}
                </p>
              ))}
            </div>
          ))}
          <hr className="my-2 border-dashed" />
          <p>Total: {formatPriceCents(order.total_cents)}</p>
          <p>{order.payment_method === "cash" ? "Cash" : "Card"}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full rounded-lg border border-zinc-200 py-2 print:hidden"
        >
          Close
        </button>
      </div>
    </div>
  );
}