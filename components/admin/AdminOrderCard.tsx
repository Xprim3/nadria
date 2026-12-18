"use client";

import { useEffect, useState, type ReactNode } from "react";
import {
  AdminButton,
  AdminModal,
  AdminModalActions,
  AdminNoteBlock,
  AdminOrderStatusPill,
  AdminSection,
} from "@/components/admin/AdminUi";
import { inputClass } from "@/components/admin/ui/form-classes";
import { formatPriceCents } from "@/lib/format";
import {
  formatElapsedSince,
  formatOrderPlacedBerlin,
} from "@/lib/admin/order-time";
import { formatAdminDeliveryAddress } from "@/lib/ordering/format-admin-delivery";
import type { AdminOrderRow } from "@/lib/ordering/admin-orders";
import type { OrderStatus } from "@/lib/ordering/types";

export type OrderPlacedDisplay = "datetime" | "elapsed";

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
        pending
          ? "grid-cols-2 min-[420px]:grid-cols-3"
          : "grid-cols-1 min-[420px]:grid-cols-2",
      ].join(" ")}
    >
      {children}
    </div>
  );
}

export function AdminOrderCard({
  order: o,
  onPatch,
  onPrint,
  placedDisplay = "datetime",
  nowMs,
}: {
  order: AdminOrderRow;
  onPatch: (id: string, body: Record<string, unknown>) => Promise<void>;
  onPrint: (o: AdminOrderRow) => void;
  placedDisplay?: OrderPlacedDisplay;
  nowMs?: number;
}) {
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");

  const placed =
    placedDisplay === "elapsed"
      ? formatElapsedSince(o.created_at, nowMs)
      : formatOrderPlacedBerlin(o.created_at);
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
                <AdminButton
                  variant="primary"
                  className="col-span-2 w-full min-[420px]:col-span-1 lg:w-auto"
                  onClick={() => onPatch(o.id, { action: "accept" })}
                >
                  Accept Order
                </AdminButton>
                <AdminButton
                  variant="danger"
                  className="w-full lg:w-auto"
                  onClick={() => setRejectOpen(true)}
                >
                  Reject
                </AdminButton>
                <AdminButton
                  variant="secondary"
                  className="w-full lg:w-auto"
                  onClick={() => onPrint(o)}
                >
                  Print 80mm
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
            {!isPending ? (
              <AdminButton
                variant="secondary"
                className="w-full lg:w-auto"
                onClick={() => onPrint(o)}
              >
                Print 80mm
              </AdminButton>
            ) : null}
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

export function AdminPrintReceipt({
  order,
  onClose,
}: {
  order: AdminOrderRow;
  onClose: () => void;
}) {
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