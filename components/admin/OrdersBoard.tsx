"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  playAdminChime,
  playAdminConfirmChime,
} from "@/components/admin/admin-chime";
import {
  AdminButton,
  AdminEmptyState,
  AdminFilterTabs,
  AdminModal,
  AdminModalActions,
  AdminNoteBlock,
  AdminOrderStatusPill,
  AdminPageHeader,
  AdminSection,
  AdminStatSplitValue,
  AdminStatStrip,
} from "@/components/admin/AdminUi";
import { formatAdminDeliveryAddress } from "@/lib/ordering/format-admin-delivery";
import { inputClass } from "@/components/admin/ui/form-classes";
import { formatPriceCents } from "@/lib/format";
import type { AdminOrderRow } from "@/lib/ordering/admin-orders";
import { vatBreakdownFromLines } from "@/lib/ordering/pricing";
import { adminStatusGroup } from "@/lib/ordering/status";
import type { OrderStatus } from "@/lib/ordering/types";

type ApiResponse = { orders: AdminOrderRow[]; pendingCount: number };

type FilterId = "all" | "pending" | "active" | "completed";

export function OrdersBoard() {
  const [orders, setOrders] = useState<AdminOrderRow[]>([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [soundOn, setSoundOn] = useState(false);
  const [filter, setFilter] = useState<FilterId>("all");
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
            <OrderCard key={o.id} order={o} onPatch={patch} onPrint={setPrintOrder} />
          ))}
        </ul>
      )}

      {printOrder ? (
        <PrintReceipt order={printOrder} onClose={() => setPrintOrder(null)} />
      ) : null}
    </div>
  );
}

function OrderCardHeader({
  orderNumber,
  placed,
  status,
}: {
  orderNumber: string;
  placed: string;
  status: OrderStatus;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-base font-semibold leading-tight tabular-nums text-[#1c1917] sm:text-lg">
          {orderNumber}
        </p>
        <p className="mt-1 text-xs tabular-nums text-[#57534e]">{placed}</p>
      </div>
      <AdminOrderStatusPill status={status} />
    </div>
  );
}

function OrderCardActions({
  pending,
  children,
}: {
  pending: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={[
        "grid gap-2 border-t border-[#e7e5e4] pt-3 lg:flex lg:flex-wrap lg:justify-end",
        pending ? "grid-cols-2 sm:grid-cols-3" : "grid-cols-1 min-[420px]:grid-cols-2",
      ].join(" ")}
    >
      {children}
    </div>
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
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");

  const placed = new Date(o.created_at).toLocaleString("en-GB", {
    timeZone: "Europe/Berlin",
    dateStyle: "short",
    timeStyle: "short",
  });
  const fulfillmentLabel = o.fulfillment_type === "pickup" ? "Pickup" : "Delivery";
  const timeLabel =
    o.requested_time_type === "asap"
      ? "ASAP"
      : o.requested_for
        ? new Date(o.requested_for).toLocaleString("en-GB", {
            timeZone: "Europe/Berlin",
            dateStyle: "short",
            timeStyle: "short",
          })
        : "Scheduled";

  const submitReject = () => {
    const trimmed = rejectReason.trim();
    if (!trimmed) return;
    void onPatch(o.id, { action: "reject", rejectionReason: trimmed });
    setRejectOpen(false);
    setRejectReason("");
  };

  const deliveryLine =
    o.fulfillment_type === "delivery"
      ? formatAdminDeliveryAddress(o)
      : null;
  const paymentLabel = o.payment_method === "cash" ? "Cash" : "Card";
  const isPending = o.status === "pending";

  return (
    <li className="min-w-0">
      <AdminSection className="@container h-full min-w-0">
        <div className="min-w-0 space-y-4">
          <OrderCardHeader
            orderNumber={o.order_number}
            placed={placed}
            status={o.status as OrderStatus}
          />

          <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm @[26rem]:grid-cols-4">
            <div className="min-w-0">
              <dt className="text-xs font-medium uppercase tracking-wide text-[#57534e]">
                Fulfillment
              </dt>
              <dd className="mt-0.5 font-semibold text-[#1c1917]">
                {fulfillmentLabel}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs font-medium uppercase tracking-wide text-[#57534e]">
                Time
              </dt>
              <dd className="mt-0.5 font-medium tabular-nums text-[#1c1917]">
                {timeLabel}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs font-medium uppercase tracking-wide text-[#57534e]">
                Payment
              </dt>
              <dd className="mt-0.5 font-medium text-[#1c1917]">{paymentLabel}</dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs font-medium uppercase tracking-wide text-[#57534e]">
                Total
              </dt>
              <dd className="mt-0.5 text-base font-semibold tabular-nums text-[#1c1917]">
                {formatPriceCents(o.total_cents)}
              </dd>
            </div>
          </dl>

          <div className="space-y-1 border-t border-[#e7e5e4] pt-3">
            <p className="text-sm font-semibold text-[#1c1917]">{o.customer_name}</p>
            <a
              href={`tel:${o.customer_phone}`}
              className="inline-flex min-h-[44px] max-w-full items-center py-1.5 font-medium tabular-nums text-[#6e1919] underline-offset-2 hover:underline"
            >
              {o.customer_phone}
            </a>
            {deliveryLine ? (
              <p className="text-sm leading-snug text-[#57534e]">{deliveryLine}</p>
            ) : null}
          </div>

          <ul className="space-y-2 border-t border-[#e7e5e4] pt-3 text-sm text-[#1c1917]">
            {o.items.map((item) => (
              <li key={item.id} className="flex gap-2.5">
                <span className="w-9 shrink-0 font-medium tabular-nums">
                  {item.quantity}×
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium leading-snug">{item.name_snapshot}</p>
                  {item.modifiers.length > 0 ? (
                    <p className="mt-0.5 text-[#57534e]">
                      {item.modifiers
                        .map((m) => `+ ${m.option_name_snapshot}`)
                        .join(" · ")}
                    </p>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>

          {o.customer_notes ? (
            <AdminNoteBlock>
              <span className="font-medium text-[#1c1917]">Note:</span>{" "}
              {o.customer_notes}
            </AdminNoteBlock>
          ) : null}

          <OrderCardActions pending={isPending}>
            {isPending ? (
              <>
                {[20, 30, 45, 60].map((min) => (
                  <AdminButton
                    key={min}
                    variant="primary"
                    className="w-full lg:w-auto"
                    onClick={() =>
                      onPatch(o.id, { action: "accept", estimatedMinutes: min })
                    }
                  >
                    Accept {min}m
                  </AdminButton>
                ))}
                <AdminButton
                  variant="danger"
                  className="w-full lg:w-auto"
                  onClick={() => setRejectOpen(true)}
                >
                  Reject
                </AdminButton>
              </>
            ) : null}
            {o.status === "confirmed" ? (
              <AdminButton
                variant="primary"
                className="w-full min-[420px]:col-span-2 lg:w-auto"
                onClick={() => onPatch(o.id, { action: "advance", target: "preparing" })}
              >
                Preparing
              </AdminButton>
            ) : null}
            {o.status === "preparing" ? (
              <AdminButton
                variant="primary"
                className="w-full min-[420px]:col-span-2 lg:w-auto"
                onClick={() => onPatch(o.id, { action: "advance", target: "ready" })}
              >
                {o.fulfillment_type === "delivery" ? "Out for delivery" : "Ready"}
              </AdminButton>
            ) : null}
            {o.status === "ready" || o.status === "out_for_delivery" ? (
              <AdminButton
                variant="primary"
                className="w-full min-[420px]:col-span-2 lg:w-auto"
                onClick={() => onPatch(o.id, { action: "advance", target: "complete" })}
              >
                Completed
              </AdminButton>
            ) : null}
            <AdminButton
              variant="secondary"
              className="w-full lg:w-auto"
              onClick={() => onPrint(o)}
            >
              Print 80mm
            </AdminButton>
          </OrderCardActions>
        </div>
      </AdminSection>

      <AdminModal
        open={rejectOpen}
        title="Reject order"
        description="Tell the customer why this order cannot be fulfilled."
        onClose={() => {
          setRejectOpen(false);
          setRejectReason("");
        }}
        footer={
          <AdminModalActions
            onCancel={() => {
              setRejectOpen(false);
              setRejectReason("");
            }}
            onConfirm={submitReject}
            confirmLabel="Reject order"
            confirmVariant="danger"
            confirmDisabled={!rejectReason.trim()}
          />
        }
      >
        <label className="block text-sm font-medium text-[#1c1917]">
          Reason
          <textarea
            className={`${inputClass} mt-1.5 min-h-[100px]`}
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Example: We are closed for delivery tonight."
          />
        </label>
      </AdminModal>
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
          <p>{new Date(order.created_at).toLocaleString("en-GB")}</p>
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
        <AdminButton variant="secondary" onClick={onClose} className="mt-4 w-full print:hidden">
          Close
        </AdminButton>
      </div>
    </div>
  );
}