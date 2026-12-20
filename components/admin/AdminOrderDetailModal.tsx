"use client";

import { useCallback, useEffect, useId, useState } from "react";
import { AdminModal, AdminModalActions, AdminOrderStatusPill } from "@/components/admin/AdminUi";
import { AdminField } from "@/components/admin/ui/AdminField";
import { AdminTextarea } from "@/components/admin/ui/AdminTextarea";
import { AdminPaymentMethodPill } from "@/components/admin/AdminOrderCard";
import {
  IconCalendar,
  IconClock,
  IconDelivery,
  IconMapPin,
  IconPickup,
  IconUser,
} from "@/components/admin/icons";
import { AdminOrderWorkflowActions } from "@/components/admin/AdminOrderWorkflowActions";
import type { OrderPlacedDisplay } from "@/components/admin/AdminOrderCard";
import {
  adminOrderPrepTimeLabel,
  adminOrderRefundPillLabel,
  formatAdminOrderBoardDateTime,
} from "@/lib/admin/admin-order-display";
import { adminOrderDrawerHeaderClass } from "@/lib/admin/admin-order-fulfillment-theme";
import { formatAdminOrderSequentialLabel } from "@/lib/admin/admin-order-sequential";
import {
  RECEIPT_RESTAURANT,
  formatModifierLine,
  orderItemLineTotalCents,
} from "@/lib/admin/admin-print-receipt";
import { formatPriceCents } from "@/lib/format";
import { formatAdminDeliveryAddress } from "@/lib/ordering/format-admin-delivery";
import type { AdminOrderRow } from "@/lib/ordering/admin-orders";
import type { OrderStatus } from "@/lib/ordering/types";
import {
  adminModalOrderSnapshotAfterExitComplete,
  mergeAdminModalOrderSnapshot,
  shouldMountAdminModalWithOrderSnapshot,
} from "@/lib/admin/admin-modal-order-snapshot";

function AdminWebSourcePill() {
  return (
    <span className="inline-flex shrink-0 rounded-pill bg-surface px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-ink-muted ring-1 ring-border">
      WEB
    </span>
  );
}

export function AdminOrderDetailModal({
  order,
  open,
  onClose,
  onPatch,
  onPrint,
  placedDisplay = "datetime",
  nowMs,
  sequentialFallback,
}: {
  order: AdminOrderRow | null;
  open: boolean;
  onClose: () => void;
  onPatch: (id: string, body: Record<string, unknown>) => Promise<void>;
  onPrint: (order: AdminOrderRow) => void;
  placedDisplay?: OrderPlacedDisplay;
  nowMs?: number;
  sequentialFallback?: number;
}) {
  void placedDisplay;
  const titleId = useId();
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [orderSnapshot, setOrderSnapshot] = useState<AdminOrderRow | null>(null);

  useEffect(() => {
    if (!order) return;
    // Retain the latest row for the exit transition when live `order` becomes null early.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- snapshot must follow polled order updates
    setOrderSnapshot(order);
  }, [order]);

  const handleClose = useCallback(() => {
    setRejectOpen(false);
    setRejectReason("");
    onClose();
  }, [onClose]);

  const handleDetailExitComplete = useCallback(() => {
    setOrderSnapshot((prev) => (open ? prev : adminModalOrderSnapshotAfterExitComplete(false)));
  }, [open]);

  const displayOrder = mergeAdminModalOrderSnapshot(orderSnapshot, order);
  const mountDetailShell = shouldMountAdminModalWithOrderSnapshot(
    open,
    orderSnapshot,
    order,
  );

  if (!mountDetailShell || !displayOrder) {
    return null;
  }

  const fulfillmentLabel =
    displayOrder.fulfillment_type === "pickup" ? "Pickup" : "Delivery";
  const FulfillmentIcon =
    displayOrder.fulfillment_type === "delivery" ? IconDelivery : IconPickup;
  const orderStatus = displayOrder.status as OrderStatus;
  const drawerHeaderClass = adminOrderDrawerHeaderClass(
    displayOrder.fulfillment_type,
    orderStatus,
  );
  const headerCloseUsesLightFg = orderStatus !== "pending";
  const sequentialLabel = formatAdminOrderSequentialLabel(
    displayOrder.order_number,
    sequentialFallback,
  );
  const boardDateSource =
    displayOrder.requested_time_type !== "asap" && displayOrder.requested_for
      ? displayOrder.requested_for
      : displayOrder.created_at;
  const boardDateTime = formatAdminOrderBoardDateTime(boardDateSource);
  const prepLabel = adminOrderPrepTimeLabel(displayOrder, nowMs);
  const itemCount = displayOrder.items.reduce((sum, item) => sum + item.quantity, 0);
  const deliveryLine =
    displayOrder.fulfillment_type === "delivery"
      ? formatAdminDeliveryAddress(displayOrder)
      : null;
  const refundPillLabel = adminOrderRefundPillLabel(displayOrder);
  const pickupLocationLine =
    displayOrder.fulfillment_type === "pickup"
      ? `In-store pickup, ${RECEIPT_RESTAURANT.addressLine}, ${RECEIPT_RESTAURANT.cityLine}`
      : null;
  const locationLine = deliveryLine ?? pickupLocationLine;
  const itemCountLabel = itemCount === 1 ? "1 item" : `${itemCount} items`;
  const deliveryTotalLabel =
    displayOrder.fulfillment_type === "delivery"
      ? displayOrder.delivery_fee_cents === 0
        ? "Free"
        : formatPriceCents(displayOrder.delivery_fee_cents)
      : null;

  const submitReject = () => {
    const trimmed = rejectReason.trim();
    if (!trimmed) return;
    void onPatch(displayOrder.id, { action: "reject", rejectionReason: trimmed });
    setRejectOpen(false);
    setRejectReason("");
    handleClose();
  };

  const headerSlot = (
    <div className="min-w-0 overflow-hidden">
      <div
        className={[
          "flex items-center justify-between gap-2 px-3 py-2.5 sm:gap-3 sm:px-4 md:px-5",
          drawerHeaderClass,
        ].join(" ")}
      >
        <h2
          id={titleId}
          className="flex min-w-0 flex-1 flex-wrap items-center gap-x-1.5 gap-y-1 text-sm font-bold leading-tight sm:text-base"
        >
          <span className="shrink-0 tabular-nums">{sequentialLabel}</span>
          <span className="inline-flex min-w-0 max-w-[5.5rem] items-center gap-1 sm:max-w-none">
            <FulfillmentIcon className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" aria-hidden />
            <span className="truncate">{fulfillmentLabel}</span>
          </span>
          <span className="h-3.5 w-px shrink-0 bg-current opacity-35" aria-hidden />
          <AdminOrderStatusPill status={orderStatus} />
        </h2>
        <button
          type="button"
          className={[
            "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg touch-manipulation admin-focus-ring motion-reduce:transition-none transition-colors",
            headerCloseUsesLightFg
              ? "text-surface hover:bg-surface/15"
              : "text-status-warning-text hover:bg-ink/10",
          ].join(" ")}
          aria-label="Close"
          onClick={handleClose}
        >
          <span aria-hidden className="text-[1.75rem] font-light leading-none">
            ×
          </span>
        </button>
      </div>
      <div className="border-b border-border bg-surface px-3 py-2 sm:px-4 md:px-5">
        <div className="flex min-w-0 flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
          <p className="flex min-w-0 items-center gap-1.5 text-xs text-ink-muted">
            <AdminWebSourcePill />
            <span className="truncate font-medium tabular-nums text-ink">
              {displayOrder.order_number}
            </span>
          </p>
          <div className="flex shrink-0 items-center gap-2 self-end text-xs tabular-nums text-ink-muted sm:self-auto">
            <span className="inline-flex items-center gap-1">
              <IconCalendar className="h-3.5 w-3.5 shrink-0" aria-hidden />
              {boardDateTime}
            </span>
            {prepLabel ? (
              <span className="inline-flex items-center gap-1 border-l border-border pl-2 text-ink">
                <IconClock className="h-3.5 w-3.5 shrink-0" aria-hidden />
                {prepLabel}
              </span>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <AdminModal
        open={open}
        variant="drawer"
        size="lg"
        title={displayOrder.order_number}
        onClose={handleClose}
        onExitComplete={handleDetailExitComplete}
        disableEscapeClose={rejectOpen}
        headerSlot={headerSlot}
        footer={
          <div className="w-full min-w-0 space-y-3">
            <dl className="space-y-1 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">Subtotal</dt>
                <dd className="font-medium tabular-nums text-ink">
                  {formatPriceCents(displayOrder.subtotal_cents)}
                </dd>
              </div>
              {deliveryTotalLabel != null ? (
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-muted">Delivery</dt>
                  <dd className="font-medium tabular-nums text-ink">{deliveryTotalLabel}</dd>
                </div>
              ) : null}
            </dl>
            <div className="border-t border-border pt-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <AdminPaymentMethodPill method={displayOrder.payment_method} />
                  {refundPillLabel ? (
                    <span className="inline-flex rounded-pill bg-surface-muted px-2.5 py-1 text-xs font-semibold text-ink-muted">
                      {refundPillLabel}
                    </span>
                  ) : null}
                </div>
                <div className="text-right">
                  <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                    Total
                  </p>
                  <p className="text-2xl font-bold tabular-nums leading-none text-ink sm:text-3xl">
                    {formatPriceCents(displayOrder.total_cents)}
                  </p>
                </div>
              </div>
            </div>
            <AdminOrderWorkflowActions
              order={displayOrder}
              onPatch={onPatch}
              onPrint={onPrint}
              onReject={() => setRejectOpen(true)}
              layout="actionBar"
              className="w-full"
            />
          </div>
        }
      >
        <div className="min-w-0 overflow-x-hidden px-3 py-3 sm:px-4 md:px-5">
          <section className="border-b border-border pb-3">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
              Client Information
            </h3>
            <div className="mt-2 flex items-start gap-2.5 py-1">
              <IconUser className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" aria-hidden />
              <div className="min-w-0 space-y-0.5">
                <p className="font-semibold text-ink">{displayOrder.customer_name}</p>
                <p className="text-sm font-medium tabular-nums text-admin-accent">
                  {displayOrder.customer_phone}
                </p>
                {displayOrder.customer_email ? (
                  <p className="text-sm text-ink-muted">{displayOrder.customer_email}</p>
                ) : null}
              </div>
            </div>
            {displayOrder.customer_notes ? (
              <div className="mt-2 border-t border-border pt-2 text-sm text-ink-muted">
                <span className="font-medium text-ink">Note:</span>{" "}
                {displayOrder.customer_notes}
              </div>
            ) : null}
          </section>

          {locationLine ? (
            <section className="border-b border-border py-3">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                Location
              </h3>
              <div className="mt-2 flex items-start gap-2.5">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-status-info-bg text-status-info-text ring-1 ring-status-info-border/60">
                  <IconMapPin className="h-4 w-4" aria-hidden />
                </span>
                <p className="min-w-0 flex-1 text-sm leading-snug text-ink">{locationLine}</p>
              </div>
              {displayOrder.delivery_floor_notes ? (
                <p className="mt-2 pl-11 text-sm text-ink-muted">
                  <span className="font-medium text-ink">Floor / access:</span>{" "}
                  {displayOrder.delivery_floor_notes}
                </p>
              ) : null}
            </section>
          ) : null}

          <section className="mt-3">
            <div className="grid grid-cols-[1.75rem_minmax(0,1fr)_auto] items-center gap-x-2 gap-y-0 border-b border-border bg-surface-muted px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wide text-ink-muted sm:px-3 sm:text-xs">
              <span>QTY</span>
              <span>Products</span>
              <span className="tabular-nums">{itemCountLabel}</span>
            </div>
            <ul className="divide-y divide-border">
              {displayOrder.items.map((item) => (
                <li
                  key={item.id}
                  className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-2 gap-y-0 py-2.5 text-sm sm:gap-x-2.5"
                >
                  <span className="font-bold tabular-nums text-ink">{item.quantity}x</span>
                  <div className="min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className="min-w-0 font-medium leading-snug text-ink">
                        {item.name_snapshot}
                      </p>
                      <p className="shrink-0 font-semibold tabular-nums text-ink">
                        {formatPriceCents(orderItemLineTotalCents(item))}
                      </p>
                    </div>
                    {item.modifiers.length > 0 ? (
                      <ul className="mt-1 space-y-0.5 pl-0.5 text-xs text-ink-muted">
                        {item.modifiers.map((mod) => (
                          <li key={`${mod.group_name_snapshot}:${mod.option_name_snapshot}`}>
                            {formatModifierLine(mod)}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                    {item.item_notes ? (
                      <p className="mt-1 pl-0.5 text-xs text-ink-muted">
                        <span className="font-medium text-ink">Item note:</span>{" "}
                        {item.item_notes}
                      </p>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          </section>

          {displayOrder.rejection_reason ? (
            <p className="mt-4 text-sm text-status-danger-text">
              <span className="font-semibold">Rejection reason:</span>{" "}
              {displayOrder.rejection_reason}
            </p>
          ) : null}
        </div>
      </AdminModal>

      <AdminModal
        open={rejectOpen}
        layer="stacked"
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
        <AdminField label="Reason" id="reject-reason-detail">
          <AdminTextarea
            id="reject-reason-detail"
            className="min-h-[100px]"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Example: We are closed for delivery tonight."
          />
        </AdminField>
      </AdminModal>
    </>
  );
}