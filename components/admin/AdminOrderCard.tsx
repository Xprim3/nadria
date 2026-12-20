"use client";

import { useEffect, useSyncExternalStore, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  AdminButton,
  AdminModal,
  AdminModalActions,
  AdminNoteBlock,
  AdminOrderStatusPill,
  AdminSection,
} from "@/components/admin/AdminUi";
import { AdminField } from "@/components/admin/ui/AdminField";
import { AdminTextarea } from "@/components/admin/ui/AdminTextarea";
import { formatPriceCents } from "@/lib/format";
import {
  formatElapsedSince,
  formatOrderPlacedBerlin,
} from "@/lib/admin/order-time";
import { formatAdminDeliveryAddress } from "@/lib/ordering/format-admin-delivery";
import { startAdminReceiptPrintSession } from "@/lib/admin/admin-receipt-print-session";
import {
  ADMIN_PRINT_RECEIPT_HOST_ID,
  ADMIN_PRINT_RECEIPT_PORTAL_ID,
  A4_ORDER_RECEIPT_PRINT_ROOT_ID,
  RECEIPT_RESTAURANT,
  formatModifierLine,
  formatReceiptDateTimeBerlin,
  orderItemLineTotalCents,
  orderItemUnitTotalCents,
  receiptDeliveryAddressBlock,
  receiptFulfillmentHeadline,
  receiptFulfillmentLabel,
  receiptPaymentLabel,
  receiptRequestedTimeLabel,
  receiptStatusLabel,
} from "@/lib/admin/admin-print-receipt";
import { adminPaymentBadgeLabel } from "@/lib/ordering/payment-labels";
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
        <p className="text-base font-semibold leading-tight tabular-nums text-ink sm:text-lg">
          {orderNumber}
        </p>
        <p className="mt-1 text-xs tabular-nums text-ink-muted">{placed}</p>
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
        "grid gap-2 border-t border-border pt-3 lg:flex lg:flex-wrap lg:justify-end",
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
  const paymentLabel = adminPaymentBadgeLabel({
    payment_method: o.payment_method,
    payment_status: o.payment_status,
  });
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
              <dt className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                Fulfillment
              </dt>
              <dd className="mt-0.5 font-semibold text-ink">
                {fulfillmentLabel}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                Time
              </dt>
              <dd className="mt-0.5 font-medium tabular-nums text-ink">
                {timeLabel}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                Payment
              </dt>
              <dd className="mt-0.5 font-medium text-ink">{paymentLabel}</dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                Total
              </dt>
              <dd className="mt-0.5 text-base font-semibold tabular-nums text-ink">
                {formatPriceCents(o.total_cents)}
              </dd>
            </div>
          </dl>

          <div className="space-y-1 border-t border-border pt-3">
            <p className="text-sm font-semibold text-ink">{o.customer_name}</p>
            <a
              href={`tel:${o.customer_phone}`}
              className="inline-flex min-h-[44px] max-w-full items-center py-1.5 font-medium tabular-nums text-admin-accent underline-offset-2 hover:underline"
            >
              {o.customer_phone}
            </a>
            {deliveryLine ? (
              <p className="text-sm leading-snug text-ink-muted">{deliveryLine}</p>
            ) : null}
          </div>

          <ul className="space-y-2 border-t border-border pt-3 text-sm text-ink">
            {o.items.map((item) => (
              <li key={item.id} className="flex gap-2.5">
                <span className="w-9 shrink-0 font-medium tabular-nums">
                  {item.quantity}×
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium leading-snug">{item.name_snapshot}</p>
                  {item.modifiers.length > 0 ? (
                    <p className="mt-0.5 text-ink-muted">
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
              <span className="font-medium text-ink">Note:</span>{" "}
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
                  Print Receipt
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
                Print Receipt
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
        <AdminField label="Reason" id="reject-reason">
          <AdminTextarea
            id="reject-reason"
            className="min-h-[100px]"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Example: We are closed for delivery tonight."
          />
        </AdminField>
      </AdminModal>
    </li>
  );
}

export function AdminPrintReceipt({
  order,
  printSessionKey,
}: {
  order: AdminOrderRow;
  printSessionKey: number;
}) {
  const isClient = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  useEffect(() => {
    document.body.dataset.adminReceiptPrint = "true";
    return () => {
      delete document.body.dataset.adminReceiptPrint;
    };
  }, []);

  useEffect(() => {
    return startAdminReceiptPrintSession();
  }, [printSessionKey]);

  const fulfillmentHeadline = receiptFulfillmentHeadline(order.fulfillment_type);
  const deliveryAddress = receiptDeliveryAddressBlock(order);
  const etaLabel =
    order.estimated_minutes != null && order.estimated_minutes > 0
      ? `Estimated: ~${order.estimated_minutes} min`
      : null;

  const receiptPortal = (
    <div id={ADMIN_PRINT_RECEIPT_PORTAL_ID} className="hidden print:block">
      <div id={ADMIN_PRINT_RECEIPT_HOST_ID}>
        <article
          id={A4_ORDER_RECEIPT_PRINT_ROOT_ID}
          className="w-full bg-surface p-6 text-ink"
        >
          <header className="border-b-2 border-ink pb-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-lg font-bold tracking-tight">{RECEIPT_RESTAURANT.name}</p>
                <p className="mt-1 text-sm text-ink-secondary">{RECEIPT_RESTAURANT.addressLine}</p>
                <p className="text-sm text-ink-secondary">{RECEIPT_RESTAURANT.cityLine}</p>
                <p className="mt-1 text-sm tabular-nums text-ink-secondary">
                  {RECEIPT_RESTAURANT.phone}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                  Order
                </p>
                <p className="text-2xl font-bold tabular-nums">{order.order_number}</p>
                <p className="mt-2 text-sm tabular-nums text-ink-secondary">
                  {formatReceiptDateTimeBerlin(order.created_at)}
                </p>
                <p className="mt-2 inline-block rounded border border-ink px-2 py-0.5 text-xs font-semibold uppercase">
                  {receiptStatusLabel(order.status)}
                </p>
              </div>
            </div>
            <div
              className="receipt-fulfillment-banner mt-4 rounded-lg border-2 border-ink bg-surface-muted px-4 py-3 text-center print:break-inside-avoid print:bg-surface"
            >
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-muted">
                Fulfillment
              </p>
              <p className="text-2xl font-black tracking-tight">{fulfillmentHeadline}</p>
              <p className="mt-1 text-sm text-ink-secondary">
                {receiptFulfillmentLabel(order.fulfillment_type)} ·{" "}
                {receiptRequestedTimeLabel(order)}
                {etaLabel ? ` · ${etaLabel}` : ""}
              </p>
            </div>
          </header>

          <section className="receipt-section mt-5 border-b border-border-strong pb-5 print:mt-2 print:pb-2 print:break-inside-avoid">
            <h2 className="text-xs font-bold uppercase tracking-wide text-ink-muted">
              Customer & delivery
            </h2>
            <p className="mt-2 text-base font-semibold">{order.customer_name}</p>
            <p className="text-sm tabular-nums">{order.customer_phone}</p>
            {order.customer_email ? (
              <p className="text-sm text-ink-secondary">{order.customer_email}</p>
            ) : null}
            {deliveryAddress ? (
              <p className="mt-2 text-sm leading-snug">{deliveryAddress}</p>
            ) : null}
            {order.delivery_floor_notes ? (
              <p className="mt-2 text-sm">
                <span className="font-semibold">Floor / access: </span>
                {order.delivery_floor_notes}
              </p>
            ) : null}
            {order.customer_notes ? (
              <div className="receipt-order-notes mt-3 rounded border border-status-warning-border bg-status-warning-bg px-3 py-2 text-sm print:break-inside-avoid print:border-2 print:border-black print:bg-surface print:text-black">
                <p className="text-xs font-bold uppercase text-status-warning-text print:text-black">
                  Order notes
                </p>
                <p className="mt-1 font-medium leading-snug text-ink">
                  {order.customer_notes}
                </p>
              </div>
            ) : null}
          </section>

          <section className="receipt-section mt-5 print:mt-2">
            <h2 className="text-xs font-bold uppercase tracking-wide text-ink-muted">Items</h2>
            <table className="receipt-items-table mt-3 w-full border-collapse text-sm print:mt-1 print:text-xs">
              <thead>
                <tr className="border-b border-ink text-left text-xs uppercase text-ink-muted">
                  <th className="pb-2 pr-2 w-12">Qty</th>
                  <th className="pb-2 pr-2">Item</th>
                  <th className="pb-2 pr-2 text-right w-24">Unit</th>
                  <th className="pb-2 text-right w-24">Line</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((item) => (
                  <tr
                    key={item.id}
                    className="border-b border-border align-top print:break-inside-avoid"
                  >
                    <td className="py-2 pr-2 font-semibold tabular-nums print:py-0.5">
                      {item.quantity}
                    </td>
                    <td className="py-2 pr-2 print:py-0.5">
                      <p className="font-medium leading-snug">{item.name_snapshot}</p>
                      {item.modifiers.length > 0 ? (
                        <ul className="mt-1 space-y-0.5 text-xs text-ink-secondary">
                          {item.modifiers.map((m) => (
                            <li key={`${m.group_name_snapshot}:${m.option_name_snapshot}`}>
                              {formatModifierLine(m)}
                            </li>
                          ))}
                        </ul>
                      ) : null}
                      {item.item_notes ? (
                        <p className="mt-1 text-xs italic text-ink-muted">Note: {item.item_notes}</p>
                      ) : null}
                    </td>
                    <td className="py-2 pr-2 text-right tabular-nums print:py-0.5">
                      {formatPriceCents(orderItemUnitTotalCents(item))}
                    </td>
                    <td className="py-2 text-right font-medium tabular-nums print:py-0.5">
                      {formatPriceCents(orderItemLineTotalCents(item))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="receipt-section receipt-totals mt-5 max-w-sm ml-auto print:mt-2 print:break-inside-avoid">
            <dl className="space-y-1.5 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">Subtotal</dt>
                <dd className="tabular-nums font-medium">
                  {formatPriceCents(order.subtotal_cents)}
                </dd>
              </div>
              {order.fulfillment_type === "delivery" ? (
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-muted">Delivery fee</dt>
                  <dd className="tabular-nums font-medium">
                    {formatPriceCents(order.delivery_fee_cents)}
                  </dd>
                </div>
              ) : null}
              <div className="flex justify-between gap-4 border-t border-ink pt-2 text-base">
                <dt className="font-bold">Total</dt>
                <dd className="font-bold tabular-nums">{formatPriceCents(order.total_cents)}</dd>
              </div>
              <div className="flex justify-between gap-4 pt-1">
                <dt className="text-ink-muted">Payment</dt>
                <dd className="font-medium">
                  {receiptPaymentLabel(order.payment_method, order.payment_status)}
                </dd>
              </div>
            </dl>
          </section>

          {order.rejection_reason ? (
            <p className="mt-4 text-sm text-ink-muted print:break-inside-avoid">
              <span className="font-semibold">Rejection reason: </span>
              {order.rejection_reason}
            </p>
          ) : null}
        </article>
      </div>
    </div>
  );

  if (!isClient) {
    return null;
  }

  return createPortal(receiptPortal, document.body);
}