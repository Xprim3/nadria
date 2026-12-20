"use client";

import {
  useEffect,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import {
  AdminModal,
  AdminModalActions,
  AdminOrderStatusPill,
} from "@/components/admin/AdminUi";
import { AdminField } from "@/components/admin/ui/AdminField";
import { AdminTextarea } from "@/components/admin/ui/AdminTextarea";
import { AdminOrderWorkflowActions } from "@/components/admin/AdminOrderWorkflowActions";
import {
  IconCalendar,
  IconCard,
  IconCash,
  IconClock,
  IconDelivery,
  IconMapPin,
  IconPayPal,
  IconPhone,
  IconPickup,
} from "@/components/admin/icons";
import { formatPriceCents } from "@/lib/format";
import {
  formatElapsedSince,
  formatOrderPlacedBerlin,
} from "@/lib/admin/order-time";
import {
  adminOrderItemCountLabel,
  adminOrderPaymentStateLabel,
  adminOrderPrepTimeLabel,
  formatAdminOrderBoardDateTime,
  formatMobileOrderStamp,
} from "@/lib/admin/admin-order-display";
import { adminOrderFulfillmentTheme } from "@/lib/admin/admin-order-fulfillment-theme";
import { formatAdminOrderQueueDisplayLabel } from "@/lib/admin/admin-order-sequential";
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

export const ADMIN_ORDER_DESKTOP_ROW_GRID =
  "xl:grid xl:grid-cols-[155px_165px_125px_minmax(190px,1fr)_230px] xl:items-center xl:gap-3";

const TICKET_ITEM_PREVIEW_LIMIT = 4;

function stopClickPropagation(event: { stopPropagation: () => void }) {
  event.stopPropagation();
}

function AdminWebSourcePill() {
  return (
    <span className="inline-flex shrink-0 rounded-pill bg-surface px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-ink-muted ring-1 ring-border">
      WEB
    </span>
  );
}

function paymentMethodShortLabel(method: string): string {
  if (method === "cash") return "Cash";
  if (method === "card") return "Card";
  if (method === "paypal") return "PayPal";
  return method;
}

function AdminPaymentMethodPill({ method }: { method: string }) {
  const label = paymentMethodShortLabel(method);
  const Icon =
    method === "card"
      ? IconCard
      : method === "paypal"
        ? IconPayPal
        : IconCash;
  return (
    <span className="inline-flex max-w-full items-center gap-1 rounded-pill bg-surface px-2 py-0.5 text-[11px] font-medium text-ink ring-1 ring-border">
      <Icon className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
      <span className="truncate">{label}</span>
    </span>
  );
}

function AdminCustomerPhonePill({ phone }: { phone: string }) {
  return (
    <a
      href={`tel:${phone}`}
      className="inline-flex max-w-full shrink-0 items-center gap-1 rounded-pill bg-surface px-2 py-0.5 text-[11px] font-semibold tabular-nums text-admin-accent ring-1 ring-border hover:bg-surface-muted"
      onClick={stopClickPropagation}
    >
      <IconPhone className="h-3.5 w-3.5 shrink-0" aria-hidden />
      <span className="truncate">{phone}</span>
    </a>
  );
}

function AdminPaymentStatePill({ label }: { label: string }) {
  if (label === "Unpaid") {
    return (
      <span className="inline-flex rounded-pill bg-status-warning-bg px-2 py-0.5 text-[11px] font-semibold text-status-warning-text">
        Unpaid
      </span>
    );
  }
  if (label === "Paid") {
    return (
      <span className="inline-flex rounded-pill bg-status-success-bg px-2 py-0.5 text-[11px] font-semibold text-status-success-text">
        Paid
      </span>
    );
  }
  return (
    <span className="inline-flex rounded-pill bg-surface-muted px-2 py-0.5 text-[11px] font-semibold text-ink-muted">
      {label}
    </span>
  );
}

function isTicketActivationKey(event: KeyboardEvent) {
  return event.key === "Enter" || event.key === " ";
}

export function AdminOrderCard({
  order: o,
  onPatch,
  onPrint,
  onOpenDetail,
  placedDisplay = "datetime",
  nowMs,
  variant = "card",
  displayNumber,
}: {
  order: AdminOrderRow;
  onPatch: (id: string, body: Record<string, unknown>) => Promise<void>;
  onPrint: (o: AdminOrderRow) => void;
  onOpenDetail?: () => void;
  placedDisplay?: OrderPlacedDisplay;
  nowMs?: number;
  variant?: "card" | "row";
  displayNumber?: number | null;
}) {
  const placed =
    placedDisplay === "elapsed"
      ? formatElapsedSince(o.created_at, nowMs)
      : formatOrderPlacedBerlin(o.created_at);
  const fulfillmentLabel = o.fulfillment_type === "pickup" ? "Pickup" : "Delivery";
  const FulfillmentIcon = o.fulfillment_type === "delivery" ? IconDelivery : IconPickup;
  const theme = adminOrderFulfillmentTheme(o.fulfillment_type);
  const queueLabel = formatAdminOrderQueueDisplayLabel(displayNumber);
  const stampSource =
    o.requested_time_type !== "asap" && o.requested_for ? o.requested_for : o.created_at;
  const stampLabel =
    placedDisplay === "elapsed" ? placed : formatMobileOrderStamp(stampSource);
  const dateTimeLabel =
    placedDisplay === "elapsed"
      ? stampLabel
      : formatAdminOrderBoardDateTime(stampSource);
  const prepLabel =
    placedDisplay === "elapsed"
      ? formatElapsedSince(o.created_at, nowMs)
      : adminOrderPrepTimeLabel(o, nowMs);
  const itemCountLabel = adminOrderItemCountLabel(o);

  const deliveryLine =
    o.fulfillment_type === "delivery" ? formatAdminDeliveryAddress(o) : null;
  const paymentLabel = adminPaymentBadgeLabel({
    payment_method: o.payment_method,
    payment_status: o.payment_status,
  });
  const paymentState = adminOrderPaymentStateLabel(o);
  const isPending = o.status === "pending";

  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");

  const previewItems = o.items.slice(0, TICKET_ITEM_PREVIEW_LIMIT);
  const hiddenItemCount = o.items.length - previewItems.length;

  const openDetail = () => {
    onOpenDetail?.();
  };

  const submitReject = () => {
    const trimmed = rejectReason.trim();
    if (!trimmed) return;
    void onPatch(o.id, { action: "reject", rejectionReason: trimmed });
    setRejectOpen(false);
    setRejectReason("");
  };

  const openableFocusClass = onOpenDetail
    ? "cursor-pointer hover:bg-surface-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-admin-accent"
    : "";

  const ticketSurfaceClass = [
    "@container rounded-xl border border-border bg-surface p-3.5 sm:p-4 touch-manipulation transition-colors",
    isPending ? "border-status-warning-border bg-status-warning-bg/40" : "",
    openableFocusClass,
  ].join(" ");

  const workflowBar = (
    <AdminOrderWorkflowActions
      order={o}
      onPatch={onPatch}
      onPrint={onPrint}
      onReject={() => setRejectOpen(true)}
      size="sm"
      layout="actionBar"
      className="min-w-0"
    />
  );

  const ticketSummary = (
    <div className="min-w-0">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p
              className={[
                "truncate font-semibold tabular-nums text-ink",
                variant === "card" ? "text-base sm:text-lg" : "text-sm",
              ].join(" ")}
            >
              {o.order_number}
            </p>
            <p
              className={[
                "mt-1 flex items-center gap-1.5 text-sm font-medium",
                queueLabel ? theme.headlineClass : "text-ink",
              ].join(" ")}
            >
              {queueLabel ? (
                <span className="shrink-0 font-bold tabular-nums">{queueLabel}</span>
              ) : null}
              <FulfillmentIcon className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden />
              {fulfillmentLabel}
            </p>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-xs tabular-nums text-ink-muted">{stampLabel}</p>
            <div className="mt-1 flex justify-end">
              <AdminOrderStatusPill status={o.status as OrderStatus} />
            </div>
          </div>
        </div>

        <p className="mt-2 text-sm font-semibold text-ink">{o.customer_name}</p>
        <a
          href={`tel:${o.customer_phone}`}
          className="inline-flex min-h-9 items-center text-sm font-medium tabular-nums text-admin-accent"
          onClick={stopClickPropagation}
        >
          {o.customer_phone}
        </a>
        {deliveryLine ? (
          <p className="line-clamp-2 text-sm leading-snug text-ink-muted">
            {deliveryLine}
          </p>
        ) : null}
        <ul className="mt-1 space-y-0.5 text-sm text-ink">
          {previewItems.map((item) => (
            <li key={item.id} className="truncate">
              <span className="font-medium tabular-nums">{item.quantity}×</span>{" "}
              {item.name_snapshot}
            </li>
          ))}
          {hiddenItemCount > 0 ? (
            <li className="text-xs font-medium text-ink-muted">
              +{hiddenItemCount} more {hiddenItemCount === 1 ? "item" : "items"}
            </li>
          ) : null}
        </ul>
        {o.customer_notes ? (
          <p className="mt-1 line-clamp-2 text-sm text-ink-muted">
            <span className="font-medium text-ink">Note:</span> {o.customer_notes}
          </p>
        ) : null}

        <div className="mt-3 flex items-end justify-between gap-3">
          <div>
            <p
              className={[
                "font-semibold tabular-nums text-ink",
                variant === "card" ? "text-xl" : "text-lg",
              ].join(" ")}
            >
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
        </div>
    </div>
  );

  const ticketQuickActionsCard = (
    <TicketQuickActions className="mt-3 flex flex-wrap justify-end gap-2 border-t border-border pt-3">
      <AdminOrderWorkflowActions
        order={o}
        onPatch={onPatch}
        onPrint={onPrint}
        onReject={() => setRejectOpen(true)}
        layout="actionBar"
        className="w-full"
      />
    </TicketQuickActions>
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
      <AdminField label="Reason" id={`reject-reason-${o.id}`}>
        <AdminTextarea
          id={`reject-reason-${o.id}`}
          className="min-h-[100px]"
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
          placeholder="Example: We are closed for delivery tonight."
        />
      </AdminField>
    </AdminModal>
  );

  const articleProps = onOpenDetail
    ? {
        role: "button" as const,
        tabIndex: 0,
        onClick: openDetail,
        onKeyDown: (event: KeyboardEvent) => {
          if (isTicketActivationKey(event)) {
            event.preventDefault();
            openDetail();
          }
        },
        "aria-label": `View order ${o.order_number}`,
      }
    : {};

  if (variant === "row") {
    return (
      <li
        className={[
          "flex min-w-0 border-b border-border last:border-b-0",
          isPending ? "bg-status-warning-bg/30" : "bg-surface",
        ].join(" ")}
      >
        <span
          className={[
            "w-[3px] shrink-0",
            isPending ? "bg-status-warning-border" : theme.accentBarClass,
          ].join(" ")}
          aria-hidden
        />
        <div className="min-w-0 flex-1">
          <article
            className={["touch-manipulation transition-colors", openableFocusClass].join(
              " ",
            )}
            {...articleProps}
          >
            <div className="min-w-0 p-3 xl:hidden">
              <div className="flex items-start justify-between gap-2">
                <p
                  className={[
                    "flex min-w-0 items-center gap-1.5 text-sm font-bold",
                    theme.headlineClass,
                  ].join(" ")}
                >
                  {queueLabel ? (
                    <span className="shrink-0 tabular-nums">{queueLabel}</span>
                  ) : null}
                  <FulfillmentIcon className="h-4 w-4 shrink-0" aria-hidden />
                  <span className="truncate">{fulfillmentLabel}</span>
                </p>
                <AdminOrderStatusPill status={o.status as OrderStatus} />
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-muted">
                {prepLabel ? (
                  <span className="inline-flex items-center gap-1 tabular-nums text-status-warning-text">
                    <IconClock className="h-3.5 w-3.5 shrink-0" />
                    {prepLabel}
                  </span>
                ) : null}
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <IconCalendar className="h-3.5 w-3.5 shrink-0" />
                  {dateTimeLabel}
                </span>
                <span className="text-ink-subtle">·</span>
                <span>{itemCountLabel}</span>
                <span className="text-ink-subtle">·</span>
                <span className="truncate font-medium text-ink">{o.customer_name}</span>
              </div>
              <div className="mt-3 flex min-w-0 items-end justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-base font-bold tabular-nums text-ink">
                    {formatPriceCents(o.total_cents)}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <AdminPaymentStatePill label={paymentState} />
                    <span className="text-xs font-medium text-ink-muted">{paymentLabel}</span>
                  </div>
                </div>
                <div className="max-w-[58%] shrink-0">
                  <TicketQuickActions onClick={stopClickPropagation}>
                    {workflowBar}
                  </TicketQuickActions>
                </div>
              </div>
            </div>

            <div
              className={[
                "hidden min-w-[940px]",
                ADMIN_ORDER_DESKTOP_ROW_GRID,
                "px-4 py-3",
              ].join(" ")}
            >
              <div className="min-w-0 space-y-1">
                <p
                  className={[
                    "flex items-center gap-1.5 text-sm font-bold",
                    theme.headlineClass,
                  ].join(" ")}
                >
                  {queueLabel ? (
                    <span className="shrink-0 tabular-nums">{queueLabel}</span>
                  ) : null}
                  <FulfillmentIcon className="h-4 w-4 shrink-0" aria-hidden />
                  <span className="truncate">{fulfillmentLabel}</span>
                </p>
                {prepLabel ? (
                  <p className="flex items-center gap-1.5 text-xs text-status-warning-text">
                    <IconClock className="h-3.5 w-3.5 shrink-0" />
                    <span className="tabular-nums">{prepLabel}</span>
                  </p>
                ) : null}
                <p className="flex items-center gap-1.5 text-xs tabular-nums text-ink-muted">
                  <IconCalendar className="h-3.5 w-3.5 shrink-0" />
                  {dateTimeLabel}
                </p>
              </div>

              <div className="min-w-0 space-y-1.5">
                <AdminOrderStatusPill status={o.status as OrderStatus} />
                <p className="flex min-w-0 flex-wrap items-center gap-1.5">
                  <AdminWebSourcePill />
                  <span className="truncate text-xs font-medium tabular-nums text-ink-muted">
                    {o.order_number}
                  </span>
                </p>
              </div>

              <div className="min-w-0 space-y-1">
                <p className="text-sm font-bold tabular-nums text-ink">
                  {formatPriceCents(o.total_cents)}
                </p>
                <AdminPaymentStatePill label={paymentState} />
                <AdminPaymentMethodPill method={o.payment_method} />
              </div>

              <div className="min-w-0 space-y-0.5 text-sm">
                <p className="flex min-w-0 flex-wrap items-center gap-2">
                  <span className="font-semibold text-ink">{o.customer_name}</span>
                  <AdminCustomerPhonePill phone={o.customer_phone} />
                </p>
                {deliveryLine ? (
                  <p className="flex items-center gap-1.5 text-xs leading-snug text-ink-muted">
                    <IconMapPin className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{deliveryLine}</span>
                  </p>
                ) : null}
                {o.customer_notes ? (
                  <p className="line-clamp-2 text-xs text-ink-muted">
                    <span className="font-medium text-ink">Note:</span> {o.customer_notes}
                  </p>
                ) : null}
              </div>

              <TicketQuickActions className="justify-self-end">
                {workflowBar}
              </TicketQuickActions>
            </div>
          </article>
        </div>
        {rejectModal}
      </li>
    );
  }

  return (
    <li className="min-w-0">
      <article className={ticketSurfaceClass} {...articleProps}>
        {ticketSummary}
        {ticketQuickActionsCard}
      </article>
      {rejectModal}
    </li>
  );
}

function TicketQuickActions({
  children,
  className,
  onClick,
}: {
  children: ReactNode;
  className?: string;
  onClick?: (event: { stopPropagation: () => void }) => void;
}) {
  return (
    <div
      className={className}
      onClick={(event) => {
        event.stopPropagation();
        onClick?.(event);
      }}
    >
      {children}
    </div>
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