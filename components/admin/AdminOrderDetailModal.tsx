"use client";

import { useCallback, useEffect, useId, useState } from "react";
import {
  AdminButton,
  AdminModal,
  AdminModalActions,
} from "@/components/admin/AdminUi";
import { AdminField } from "@/components/admin/ui/AdminField";
import { AdminTextarea } from "@/components/admin/ui/AdminTextarea";
import {
  IconClock,
  IconDelivery,
  IconMapPin,
  IconPickup,
  IconUser,
} from "@/components/admin/icons";
import { AdminOrderWorkflowActions } from "@/components/admin/AdminOrderWorkflowActions";
import type { OrderPlacedDisplay } from "@/components/admin/AdminOrderCard";
import {
  adminOrderPaymentStateLabel,
  adminOrderPrepTimeLabel,
  adminOrderRequestedTimeLabel,
} from "@/lib/admin/admin-order-display";
import { adminOrderFulfillmentTheme } from "@/lib/admin/admin-order-fulfillment-theme";
import { formatAdminOrderQueueDisplayLabel } from "@/lib/admin/admin-order-sequential";
import { formatOrderPlacedBerlin } from "@/lib/admin/order-time";
import {
  formatModifierLine,
  orderItemLineTotalCents,
  receiptPaymentLabel,
} from "@/lib/admin/admin-print-receipt";
import { formatPriceCents } from "@/lib/format";
import { formatAdminDeliveryAddress } from "@/lib/ordering/format-admin-delivery";
import type { AdminOrderRow } from "@/lib/ordering/admin-orders";
import { adminStatusLabel } from "@/lib/ordering/status";
import type { OrderStatus } from "@/lib/ordering/types";
import {
  adminModalOrderSnapshotAfterExitComplete,
  mergeAdminModalOrderSnapshot,
  shouldMountAdminModalWithOrderSnapshot,
} from "@/lib/admin/admin-modal-order-snapshot";

function AdminWebSourcePill() {
  return (
    <span className="inline-flex shrink-0 rounded-pill bg-surface px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-ink-muted ring-1 ring-border">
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
  displayNumber,
}: {
  order: AdminOrderRow | null;
  open: boolean;
  onClose: () => void;
  onPatch: (id: string, body: Record<string, unknown>) => Promise<void>;
  onPrint: (order: AdminOrderRow) => void;
  placedDisplay?: OrderPlacedDisplay;
  nowMs?: number;
  displayNumber?: number | null;
}) {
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

  const placed = formatOrderPlacedBerlin(displayOrder.created_at);
  const fulfillmentLabel =
    displayOrder.fulfillment_type === "pickup" ? "Pickup" : "Delivery";
  const FulfillmentIcon =
    displayOrder.fulfillment_type === "delivery" ? IconDelivery : IconPickup;
  const theme = adminOrderFulfillmentTheme(displayOrder.fulfillment_type);
  const queueLabel = formatAdminOrderQueueDisplayLabel(displayNumber);
  const timeLabel = adminOrderRequestedTimeLabel(displayOrder);
  const prepLabel =
    placedDisplay === "elapsed"
      ? null
      : adminOrderPrepTimeLabel(displayOrder, nowMs);
  const itemCount = displayOrder.items.reduce((sum, item) => sum + item.quantity, 0);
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

  const headerSlot = (
    <div>
      <div
        className={[
          "flex items-center gap-2 px-4 py-3 md:px-5",
          theme.drawerHeaderClass,
        ].join(" ")}
      >
        <h2 id={titleId} className="flex min-w-0 flex-1 items-center gap-2 text-base font-bold">
          {queueLabel ? (
            <span className="shrink-0 tabular-nums">{queueLabel}</span>
          ) : null}
          <FulfillmentIcon className="h-5 w-5 shrink-0" aria-hidden />
          <span className="truncate">{fulfillmentLabel}</span>
        </h2>
        <span className="shrink-0 rounded-pill bg-surface/20 px-2.5 py-0.5 text-xs font-semibold ring-1 ring-surface/25">
          {adminStatusLabel(displayOrder.status as OrderStatus)}
        </span>
        <AdminButton
          type="button"
          variant="ghost"
          size="sm"
          className="min-w-9 shrink-0 px-2 text-white/90 hover:bg-white/15 hover:text-white"
          aria-label="Close"
          onClick={handleClose}
        >
          <span aria-hidden className="text-lg leading-none">
            ×
          </span>
        </AdminButton>
      </div>
      <div className="border-b border-border bg-surface px-4 py-3 text-xs text-ink-muted md:px-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex min-w-0 flex-wrap items-center gap-2">
            <AdminWebSourcePill />
            <span>Placed {placed} (Berlin time)</span>
          </p>
          <p className="flex items-center gap-1.5">
            {prepLabel ? (
              <>
                <IconClock className="h-3.5 w-3.5 shrink-0 text-status-warning-text" />
                <span className="tabular-nums text-status-warning-text">{prepLabel}</span>
                <span className="text-ink-subtle">·</span>
              </>
            ) : null}
            <span>{timeLabel}</span>
          </p>
        </div>
        <p className="mt-1.5 font-medium tabular-nums text-ink">
          {displayOrder.order_number}
        </p>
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
          <div className="w-full space-y-3">
            {displayOrder.fulfillment_type === "delivery" ? (
              <dl className="space-y-1.5 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-muted">Subtotal</dt>
                  <dd className="font-medium tabular-nums text-ink">
                    {formatPriceCents(displayOrder.subtotal_cents)}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-muted">Delivery fee</dt>
                  <dd className="font-medium tabular-nums text-ink">
                    {formatPriceCents(displayOrder.delivery_fee_cents)}
                  </dd>
                </div>
              </dl>
            ) : null}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-sm">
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
                <span className="font-semibold text-ink">
                  Total {formatPriceCents(displayOrder.total_cents)}
                </span>
              </div>
              <span className="font-medium text-ink">{paymentMethodLabel}</span>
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
        <div className="px-4 py-4 md:px-5">
          <section className="space-y-0 border-b border-border pb-4">
            <div className="flex items-start gap-2.5 py-2">
              <IconUser className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" />
              <div className="min-w-0">
                <p className="font-semibold text-ink">{displayOrder.customer_name}</p>
                <a
                  href={`tel:${displayOrder.customer_phone}`}
                  className="inline-flex min-h-9 items-center text-sm font-medium tabular-nums text-admin-accent"
                >
                  {displayOrder.customer_phone}
                </a>
                {displayOrder.customer_email ? (
                  <a
                    href={`mailto:${displayOrder.customer_email}`}
                    className="block text-sm text-ink-muted hover:text-admin-accent"
                  >
                    {displayOrder.customer_email}
                  </a>
                ) : null}
              </div>
            </div>
            {deliveryLine ? (
              <div className="flex items-start gap-2.5 border-t border-border py-2">
                <IconMapPin className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" />
                <p className="text-sm leading-snug text-ink">{deliveryLine}</p>
              </div>
            ) : null}
            {displayOrder.customer_notes ? (
              <div className="border-t border-border py-2 text-sm text-ink-muted">
                <span className="font-medium text-ink">Note:</span>{" "}
                {displayOrder.customer_notes}
              </div>
            ) : null}
          </section>

          <section className="mt-4">
            <div className="flex items-center justify-between gap-2 border-b border-border bg-surface-muted px-3 py-2 text-xs font-semibold uppercase tracking-wide text-ink-muted">
              <span>Items</span>
              <span className="tabular-nums">{itemCount}</span>
            </div>
            <ul className="divide-y divide-border">
              {displayOrder.items.map((item) => (
                <li key={item.id} className="flex gap-3 py-2.5 text-sm">
                  <span className="w-6 shrink-0 font-semibold tabular-nums text-ink">
                    {item.quantity}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-medium leading-snug text-ink">
                        {item.name_snapshot}
                      </p>
                      <p className="shrink-0 font-semibold tabular-nums text-ink">
                        {formatPriceCents(orderItemLineTotalCents(item))}
                      </p>
                    </div>
                    {item.modifiers.length > 0 ? (
                      <ul className="mt-1 space-y-0.5 text-xs text-ink-muted">
                        {item.modifiers.map((mod) => (
                          <li key={`${mod.group_name_snapshot}:${mod.option_name_snapshot}`}>
                            {formatModifierLine(mod)}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                    {item.item_notes ? (
                      <p className="mt-1 text-xs text-ink-muted">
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