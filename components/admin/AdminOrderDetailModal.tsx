"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AdminModal,
  AdminModalActions,
  AdminNoteBlock,
  AdminOrderStatusPill,
} from "@/components/admin/AdminUi";
import { AdminBadge } from "@/components/admin/ui/AdminBadge";
import { AdminField } from "@/components/admin/ui/AdminField";
import { AdminTextarea } from "@/components/admin/ui/AdminTextarea";
import { IconDelivery, IconPickup } from "@/components/admin/icons";
import { AdminOrderWorkflowActions } from "@/components/admin/AdminOrderWorkflowActions";
import type { OrderPlacedDisplay } from "@/components/admin/AdminOrderCard";
import {
  adminOrderPaymentStateLabel,
  adminOrderRequestedTimeLabel,
} from "@/lib/admin/admin-order-display";
import {
  formatElapsedSince,
  formatOrderPlacedBerlin,
} from "@/lib/admin/order-time";
import {
  formatModifierLine,
  orderItemLineTotalCents,
  orderItemUnitTotalCents,
  receiptPaymentLabel,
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

export function AdminOrderDetailModal({
  order,
  open,
  onClose,
  onPatch,
  onPrint,
  placedDisplay = "datetime",
  nowMs,
}: {
  order: AdminOrderRow | null;
  open: boolean;
  onClose: () => void;
  onPatch: (id: string, body: Record<string, unknown>) => Promise<void>;
  onPrint: (order: AdminOrderRow) => void;
  placedDisplay?: OrderPlacedDisplay;
  nowMs?: number;
}) {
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

  const placed =
    placedDisplay === "elapsed"
      ? formatElapsedSince(displayOrder.created_at, nowMs)
      : formatOrderPlacedBerlin(displayOrder.created_at);
  const fulfillmentLabel =
    displayOrder.fulfillment_type === "pickup" ? "Pickup" : "Delivery";
  const FulfillmentIcon =
    displayOrder.fulfillment_type === "delivery" ? IconDelivery : IconPickup;
  const timeLabel = adminOrderRequestedTimeLabel(displayOrder);
  const deliveryLine =
    displayOrder.fulfillment_type === "delivery"
      ? formatAdminDeliveryAddress(displayOrder)
      : null;
  const paymentState = adminOrderPaymentStateLabel(displayOrder);
  const paymentMethodLabel = receiptPaymentLabel(
    displayOrder.payment_method,
    displayOrder.payment_status,
  );

  const submitReject = () => {
    const trimmed = rejectReason.trim();
    if (!trimmed) return;
    void onPatch(displayOrder.id, { action: "reject", rejectionReason: trimmed });
    setRejectOpen(false);
    setRejectReason("");
    handleClose();
  };

  return (
    <>
      <AdminModal
        open={open}
        variant="drawer"
        size="lg"
        title={displayOrder.order_number}
        description={`Placed ${placed} (Berlin time) · Requested ${timeLabel}`}
        onClose={handleClose}
        onExitComplete={handleDetailExitComplete}
        disableEscapeClose={rejectOpen}
        headerExtra={
          <div className="flex flex-wrap items-center gap-2">
            <AdminOrderStatusPill status={displayOrder.status as OrderStatus} />
            <span className="inline-flex items-center gap-1.5 rounded-pill bg-surface-muted px-2.5 py-1 text-xs font-semibold text-ink">
              <FulfillmentIcon className="h-3.5 w-3.5 text-ink-muted" />
              {fulfillmentLabel}
            </span>
            {placedDisplay === "elapsed" ? (
              <AdminBadge variant="neutral">{timeLabel}</AdminBadge>
            ) : null}
          </div>
        }
        footer={
          <div className="w-full space-y-3">
            <dl className="space-y-1.5 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">Subtotal</dt>
                <dd className="font-medium tabular-nums text-ink">
                  {formatPriceCents(displayOrder.subtotal_cents)}
                </dd>
              </div>
              {displayOrder.fulfillment_type === "delivery" ? (
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-muted">Delivery fee</dt>
                  <dd className="font-medium tabular-nums text-ink">
                    {formatPriceCents(displayOrder.delivery_fee_cents)}
                  </dd>
                </div>
              ) : null}
            </dl>
            <div className="flex items-end justify-between gap-4 border-t border-border pt-3">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  {paymentState === "Unpaid" ? (
                    <span className="rounded-pill bg-status-warning-bg px-2.5 py-1 text-xs font-semibold text-status-warning-text">
                      Unpaid
                    </span>
                  ) : (
                    <span className="rounded-pill bg-surface-muted px-2.5 py-1 text-xs font-semibold text-ink">
                      {paymentState}
                    </span>
                  )}
                  <span className="text-sm font-medium text-ink">{paymentMethodLabel}</span>
                </div>
                {displayOrder.estimated_minutes != null &&
                displayOrder.estimated_minutes > 0 ? (
                  <p className="text-xs text-ink-muted">
                    Estimated prep: ~{displayOrder.estimated_minutes} min
                  </p>
                ) : null}
              </div>
              <p className="text-xl font-bold tabular-nums text-ink">
                {formatPriceCents(displayOrder.total_cents)}
              </p>
            </div>
            <AdminOrderWorkflowActions
              order={displayOrder}
              onPatch={onPatch}
              onPrint={onPrint}
              onReject={() => setRejectOpen(true)}
              className="flex w-full flex-wrap gap-2 [&_button]:flex-1 [&_button]:sm:flex-none"
            />
          </div>
        }
      >
        <div className="space-y-6">
          <section className="space-y-2 border-b border-border pb-5">
            <h3 className="text-xs font-medium uppercase tracking-wide text-ink-muted">
              Customer
            </h3>
            <p className="text-base font-semibold text-ink">{displayOrder.customer_name}</p>
            <a
              href={`tel:${displayOrder.customer_phone}`}
              className="inline-flex min-h-9 items-center text-sm font-medium tabular-nums text-admin-accent underline-offset-2 hover:underline"
              onClick={(e) => e.stopPropagation()}
            >
              {displayOrder.customer_phone}
            </a>
            {displayOrder.customer_email ? (
              <a
                href={`mailto:${displayOrder.customer_email}`}
                className="block text-sm text-ink-muted underline-offset-2 hover:text-ink hover:underline"
                onClick={(e) => e.stopPropagation()}
              >
                {displayOrder.customer_email}
              </a>
            ) : null}
            {deliveryLine ? (
              <p className="text-sm leading-snug text-ink">{deliveryLine}</p>
            ) : null}
            {displayOrder.delivery_floor_notes ? (
              <p className="text-sm text-ink-muted">
                <span className="font-medium text-ink">Floor / access:</span>{" "}
                {displayOrder.delivery_floor_notes}
              </p>
            ) : null}
            {displayOrder.delivery_zone_name ? (
              <p className="text-sm text-ink-muted">
                <span className="font-medium text-ink">Zone:</span>{" "}
                {displayOrder.delivery_zone_name}
              </p>
            ) : null}
          </section>

          {displayOrder.customer_notes ? (
            <AdminNoteBlock>
              <span className="font-medium text-ink">Order note:</span>{" "}
              {displayOrder.customer_notes}
            </AdminNoteBlock>
          ) : null}

          <section>
            <h3 className="text-xs font-medium uppercase tracking-wide text-ink-muted">
              Items
            </h3>
            <ul className="mt-2 divide-y divide-border">
              {displayOrder.items.map((item) => (
                <li key={item.id} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                  <span className="w-8 shrink-0 pt-0.5 text-sm font-semibold tabular-nums text-ink">
                    {item.quantity}×
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium leading-snug text-ink">
                      {item.name_snapshot}
                    </p>
                    {item.modifiers.length > 0 ? (
                      <ul className="mt-1 space-y-0.5 text-sm text-ink-muted">
                        {item.modifiers.map((mod) => (
                          <li key={`${mod.group_name_snapshot}:${mod.option_name_snapshot}`}>
                            {formatModifierLine(mod)}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                    {item.item_notes ? (
                      <p className="mt-1 text-sm text-ink-muted">
                        <span className="font-medium text-ink">Item note:</span>{" "}
                        {item.item_notes}
                      </p>
                    ) : null}
                  </div>
                  <div className="shrink-0 text-right text-sm">
                    <p className="tabular-nums text-ink-muted">
                      {formatPriceCents(orderItemUnitTotalCents(item))} ea
                    </p>
                    <p className="font-semibold tabular-nums text-ink">
                      {formatPriceCents(orderItemLineTotalCents(item))}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          {displayOrder.rejection_reason ? (
            <p className="border-t border-border pt-4 text-sm text-status-danger-text">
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