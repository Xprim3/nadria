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
import { IconDelivery, IconPickup } from "@/components/admin/icons";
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

function formatMobileOrderStamp(iso: string) {
  const date = new Date(iso);
  const time = date.toLocaleString("en-GB", {
    timeZone: "Europe/Berlin",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const day = date.toLocaleString("en-GB", {
    timeZone: "Europe/Berlin",
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
  });
  return `${time} - ${day}`;
}

function mobilePaymentState(order: AdminOrderRow) {
  const status = order.payment_status ?? null;
  if (status === "paid") return "Paid";
  if (status === "refunded") return "Refunded";
  if (status === "partially_refunded") return "Partially refunded";
  if (status === "failed") return "Failed";
  if (status === "pending") return "Pending";
  return "Unpaid";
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
  variant = "card",
}: {
  order: AdminOrderRow;
  onPatch: (id: string, body: Record<string, unknown>) => Promise<void>;
  onPrint: (o: AdminOrderRow) => void;
  placedDisplay?: OrderPlacedDisplay;
  nowMs?: number;
  variant?: "card" | "row";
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
  const actionClass = variant === "row" ? "min-w-[5.5rem] flex-1 sm:flex-none" : "w-full lg:w-auto";

  const actions = (
    <>
      {isPending ? (
        <>
          <AdminButton
            variant="primary"
            className={actionClass}
            onClick={() => onPatch(o.id, { action: "accept" })}
          >
            Accept
          </AdminButton>
          <AdminButton
            variant="danger"
            className={actionClass}
            onClick={() => setRejectOpen(true)}
          >
            Reject
          </AdminButton>
        </>
      ) : null}
      {o.status === "confirmed" ? (
        <AdminButton
          variant="primary"
          className={actionClass}
          onClick={() => onPatch(o.id, { action: "advance", target: "preparing" })}
        >
          Preparing
        </AdminButton>
      ) : null}
      {o.status === "preparing" ? (
        <AdminButton
          variant="primary"
          className={actionClass}
          onClick={() => onPatch(o.id, { action: "advance", target: "ready" })}
        >
          {o.fulfillment_type === "delivery" ? "Out for delivery" : "Ready"}
        </AdminButton>
      ) : null}
      {o.status === "ready" || o.status === "out_for_delivery" ? (
        <AdminButton
          variant="primary"
          className={actionClass}
          onClick={() => onPatch(o.id, { action: "advance", target: "complete" })}
        >
          Finish
        </AdminButton>
      ) : null}
      <AdminButton
        variant="secondary"
        className={actionClass}
        onClick={() => onPrint(o)}
      >
        Print
      </AdminButton>
    </>
  );

  const rejectModal = (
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
  );

  if (variant === "row") {
    const FulfillmentIcon = o.fulfillment_type === "delivery" ? IconDelivery : IconPickup;
    const stampSource =
      o.requested_time_type !== "asap" && o.requested_for ? o.requested_for : o.created_at;
    const paymentState = mobilePaymentState(o);

    return (
      <li
        className={[
          "min-w-0 md:border-b md:border-border md:last:border-b-0",
          isPending ? "md:bg-status-warning-bg/60" : "md:bg-surface",
        ].join(" ")}
      >
        <article className="rounded-xl border border-border bg-surface p-3 md:hidden">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold tabular-nums text-ink">
                {o.order_number}
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-ink">
                <FulfillmentIcon className="h-4 w-4 shrink-0 text-ink-muted" />
                {fulfillmentLabel}
              </p>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-xs tabular-nums text-ink-muted">
                {formatMobileOrderStamp(stampSource)}
              </p>
              <div className="mt-1 flex justify-end">
                <AdminOrderStatusPill status={o.status as OrderStatus} />
              </div>
            </div>
          </div>

          <p className="mt-2 text-sm font-semibold text-ink">{o.customer_name}</p>
          <a
            href={`tel:${o.customer_phone}`}
            className="inline-flex min-h-9 items-center text-sm font-medium tabular-nums text-admin-accent"
          >
            {o.customer_phone}
          </a>
          {deliveryLine ? (
            <p className="text-sm leading-snug text-ink-muted">{deliveryLine}</p>
          ) : null}
          <ul className="mt-1 space-y-0.5 text-sm text-ink">
            {o.items.map((item) => (
              <li key={item.id}>
                <span className="font-medium tabular-nums">{item.quantity}×</span>{" "}
                {item.name_snapshot}
              </li>
            ))}
          </ul>
          {o.customer_notes ? (
            <p className="mt-1 text-sm text-ink-muted">
              <span className="font-medium text-ink">Note:</span> {o.customer_notes}
            </p>
          ) : null}

          <div className="mt-3 flex items-end justify-between gap-3">
            <div>
              <p className="text-lg font-semibold tabular-nums text-ink">
                {formatPriceCents(o.total_cents)}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                <p className="text-xs font-medium text-ink-muted">{paymentLabel}</p>
                {paymentState === "Unpaid" ? (
                  <span className="rounded-pill bg-status-warning-bg px-2 py-0.5 text-xs font-semibold text-status-warning-text">
                    Unpaid
                  </span>
                ) : null}
              </div>
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              {isPending ? (
                <>
                  <AdminButton
                    variant="primary"
                    size="sm"
                    onClick={() => onPatch(o.id, { action: "accept" })}
                  >
                    Accept
                  </AdminButton>
                  <AdminButton
                    variant="dangerSoft"
                    size="sm"
                    onClick={() => setRejectOpen(true)}
                  >
                    Reject
                  </AdminButton>
                </>
              ) : (
                <>
                  {o.status === "confirmed" ? (
                    <AdminButton
                      variant="primary"
                      size="sm"
                      onClick={() => onPatch(o.id, { action: "advance", target: "preparing" })}
                    >
                      Preparing
                    </AdminButton>
                  ) : null}
                  {o.status === "preparing" ? (
                    <AdminButton
                      variant="primary"
                      size="sm"
                      onClick={() => onPatch(o.id, { action: "advance", target: "ready" })}
                    >
                      {o.fulfillment_type === "delivery" ? "Out for delivery" : "Ready"}
                    </AdminButton>
                  ) : null}
                  {o.status === "ready" || o.status === "out_for_delivery" ? (
                    <AdminButton
                      variant="primary"
                      size="sm"
                      onClick={() => onPatch(o.id, { action: "advance", target: "complete" })}
                    >
                      Finish
                    </AdminButton>
                  ) : null}
                  <AdminButton variant="secondary" size="sm" onClick={() => onPrint(o)}>
                    Print
                  </AdminButton>
                </>
              )}
            </div>
          </div>
        </article>

        <div className="hidden gap-3 px-3 py-3 sm:px-4 md:grid lg:grid-cols-[10.5rem_minmax(0,1fr)_auto] lg:items-start">
          <div className="min-w-0">
            <p className="font-semibold tabular-nums text-ink">{o.order_number}</p>
            <p className="mt-0.5 text-xs tabular-nums text-ink-muted">{placed}</p>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <span className="rounded-pill bg-surface-muted px-2 py-0.5 text-xs font-semibold text-ink">
                {fulfillmentLabel}
              </span>
              <AdminOrderStatusPill status={o.status as OrderStatus} />
            </div>
            <p className="mt-2 text-xs tabular-nums text-ink-muted">{timeLabel}</p>
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <p className="text-base font-semibold tabular-nums text-ink">
                {formatPriceCents(o.total_cents)}
              </p>
              <p className="text-sm font-medium text-ink-muted">{paymentLabel}</p>
            </div>
            <p className="mt-1 text-sm font-semibold text-ink">{o.customer_name}</p>
            <a
              href={`tel:${o.customer_phone}`}
              className="inline-flex min-h-9 items-center text-sm font-medium tabular-nums text-admin-accent underline-offset-2 hover:underline"
            >
              {o.customer_phone}
            </a>
            {deliveryLine ? (
              <p className="text-sm leading-snug text-ink-muted">{deliveryLine}</p>
            ) : null}
            <ul className="mt-2 space-y-1 text-sm text-ink">
              {o.items.map((item) => (
                <li key={item.id}>
                  <span className="font-medium tabular-nums">{item.quantity}×</span>{" "}
                  {item.name_snapshot}
                  {item.modifiers.length > 0 ? (
                    <span className="text-ink-muted">
                      {" "}
                      · {item.modifiers.map((m) => m.option_name_snapshot).join(", ")}
                    </span>
                  ) : null}
                </li>
              ))}
            </ul>
            {o.customer_notes ? (
              <p className="mt-2 text-sm text-ink-muted">
                <span className="font-medium text-ink">Note:</span> {o.customer_notes}
              </p>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-2 lg:justify-end">{actions}</div>
        </div>
        {rejectModal}
      </li>
    );
  }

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

          <OrderCardActions pending={isPending}>{actions}</OrderCardActions>
        </div>
      </AdminSection>
      {rejectModal}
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