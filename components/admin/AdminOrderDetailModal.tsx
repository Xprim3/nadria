"use client";

import { useState } from "react";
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
import { adminPaymentBadgeLabel } from "@/lib/ordering/payment-labels";
import type { AdminOrderRow } from "@/lib/ordering/admin-orders";
import type { OrderStatus } from "@/lib/ordering/types";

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

  if (!order) {
    return null;
  }

  const placed =
    placedDisplay === "elapsed"
      ? formatElapsedSince(order.created_at, nowMs)
      : formatOrderPlacedBerlin(order.created_at);
  const fulfillmentLabel =
    order.fulfillment_type === "pickup" ? "Pickup" : "Delivery";
  const FulfillmentIcon =
    order.fulfillment_type === "delivery" ? IconDelivery : IconPickup;
  const timeLabel = adminOrderRequestedTimeLabel(order);
  const deliveryLine =
    order.fulfillment_type === "delivery"
      ? formatAdminDeliveryAddress(order)
      : null;
  const paymentLabel = adminPaymentBadgeLabel({
    payment_method: order.payment_method,
    payment_status: order.payment_status,
  });
  const paymentState = adminOrderPaymentStateLabel(order);

  const submitReject = () => {
    const trimmed = rejectReason.trim();
    if (!trimmed) return;
    void onPatch(order.id, { action: "reject", rejectionReason: trimmed });
    setRejectOpen(false);
    setRejectReason("");
    onClose();
  };

  return (
    <>
      <AdminModal
        open={open}
        size="lg"
        title={order.order_number}
        description={`Placed ${placed} (Berlin time)`}
        onClose={onClose}
        headerExtra={
          <div className="flex flex-wrap items-center gap-2">
            <AdminOrderStatusPill status={order.status as OrderStatus} />
            <span className="inline-flex items-center gap-1.5 rounded-pill bg-surface-muted px-2.5 py-1 text-xs font-semibold text-ink">
              <FulfillmentIcon className="h-3.5 w-3.5 text-ink-muted" />
              {fulfillmentLabel}
            </span>
            <AdminBadge variant="neutral">{timeLabel}</AdminBadge>
          </div>
        }
        footer={
          <div className="flex w-full flex-wrap gap-2 sm:justify-end">
            <AdminButton variant="secondary" onClick={onClose} className="flex-1 sm:flex-none">
              Close
            </AdminButton>
            <AdminOrderWorkflowActions
              order={order}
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
            <p className="text-base font-semibold text-ink">{order.customer_name}</p>
            <a
              href={`tel:${order.customer_phone}`}
              className="inline-flex min-h-9 items-center text-sm font-medium tabular-nums text-admin-accent underline-offset-2 hover:underline"
              onClick={(e) => e.stopPropagation()}
            >
              {order.customer_phone}
            </a>
            {order.customer_email ? (
              <p className="text-sm text-ink-muted">{order.customer_email}</p>
            ) : null}
            {deliveryLine ? (
              <p className="text-sm leading-snug text-ink">{deliveryLine}</p>
            ) : null}
            {order.delivery_floor_notes ? (
              <p className="text-sm text-ink-muted">
                <span className="font-medium text-ink">Floor / access:</span>{" "}
                {order.delivery_floor_notes}
              </p>
            ) : null}
            {order.delivery_zone_name ? (
              <p className="text-sm text-ink-muted">
                <span className="font-medium text-ink">Zone:</span>{" "}
                {order.delivery_zone_name}
              </p>
            ) : null}
          </section>

          {order.customer_notes ? (
            <AdminNoteBlock>
              <span className="font-medium text-ink">Order note:</span>{" "}
              {order.customer_notes}
            </AdminNoteBlock>
          ) : null}

          <section>
            <h3 className="text-xs font-medium uppercase tracking-wide text-ink-muted">
              Items
            </h3>
            <ul className="mt-2 divide-y divide-border">
              {order.items.map((item) => (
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
                {formatPriceCents(order.subtotal_cents)}
              </span>
            </div>
            {order.fulfillment_type === "delivery" ? (
              <div className="flex justify-between gap-4 text-sm">
                <span className="text-ink-muted">Delivery fee</span>
                <span className="font-medium tabular-nums text-ink">
                  {formatPriceCents(order.delivery_fee_cents)}
                </span>
              </div>
            ) : null}
            <div className="flex justify-between gap-4 border-t border-border pt-2 text-base">
              <span className="font-semibold text-ink">Total</span>
              <span className="font-semibold tabular-nums text-ink">
                {formatPriceCents(order.total_cents)}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-1 text-sm">
              <span className="text-ink-muted">Payment</span>
              <span className="font-medium text-ink">
                {receiptPaymentLabel(order.payment_method, order.payment_status)}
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
            {order.estimated_minutes != null && order.estimated_minutes > 0 ? (
              <p className="text-sm text-ink-muted">
                Estimated prep: ~{order.estimated_minutes} min
              </p>
            ) : null}
            {order.rejection_reason ? (
              <p className="text-sm text-status-danger-text">
                <span className="font-semibold">Rejection reason:</span>{" "}
                {order.rejection_reason}
              </p>
            ) : null}
          </section>
        </div>
      </AdminModal>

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