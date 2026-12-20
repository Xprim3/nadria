"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AdminButton,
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
        size="lg"
        title={displayOrder.order_number}
        description={`Placed ${placed} (Berlin time)`}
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
            <AdminBadge variant="neutral">{timeLabel}</AdminBadge>
          </div>
        }
        footer={
          <div className="flex w-full flex-wrap gap-2 sm:justify-end">
            <AdminButton variant="secondary" onClick={handleClose} className="flex-1 sm:flex-none">
              Close
            </AdminButton>
            <AdminOrderWorkflowActions
              order={displayOrder}
              onPatch={onPatch}
              onPrint={onPrint}
              onReject={() => setRejectOpen(true)}
              className="flex flex-1 flex-wrap gap-2 sm:flex-none sm:justify-end"
            />
          </div>
        }
      >
        <div className="space-y-5">
          <section className="space-y-2">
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
              <p className="text-sm text-ink-muted">{displayOrder.customer_email}</p>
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

          <section className="space-y-2 border-t border-border pt-4">
            <div className="flex justify-between gap-4 text-sm">
              <span className="text-ink-muted">Subtotal</span>
              <span className="font-medium tabular-nums text-ink">
                {formatPriceCents(displayOrder.subtotal_cents)}
              </span>
            </div>
            {displayOrder.fulfillment_type === "delivery" ? (
              <div className="flex justify-between gap-4 text-sm">
                <span className="text-ink-muted">Delivery fee</span>
                <span className="font-medium tabular-nums text-ink">
                  {formatPriceCents(displayOrder.delivery_fee_cents)}
                </span>
              </div>
            ) : null}
            <div className="flex justify-between gap-4 border-t border-border pt-2 text-base">
              <span className="font-semibold text-ink">Total</span>
              <span className="font-semibold tabular-nums text-ink">
                {formatPriceCents(displayOrder.total_cents)}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-1 text-sm">
              <span className="text-ink-muted">Payment</span>
              <span className="font-medium text-ink">
                {receiptPaymentLabel(
                  displayOrder.payment_method,
                  displayOrder.payment_status,
                )}
              </span>
              {paymentState === "Unpaid" ? (
                <span className="rounded-pill bg-status-warning-bg px-2 py-0.5 text-xs font-semibold text-status-warning-text">
                  Unpaid
                </span>
              ) : (
                <span className="rounded-pill bg-surface-muted px-2 py-0.5 text-xs font-semibold text-ink">
                  {paymentState}
                </span>
              )}
            </div>
            {displayOrder.estimated_minutes != null && displayOrder.estimated_minutes > 0 ? (
              <p className="text-sm text-ink-muted">
                Estimated prep: ~{displayOrder.estimated_minutes} min
              </p>
            ) : null}
            {displayOrder.rejection_reason ? (
              <p className="text-sm text-status-danger-text">
                <span className="font-semibold">Rejection reason:</span>{" "}
                {displayOrder.rejection_reason}
              </p>
            ) : null}
          </section>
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