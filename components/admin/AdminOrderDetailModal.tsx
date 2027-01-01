"use client";

import { useCallback, useEffect, useId, useState } from "react";
import {
  AdminModalActions,
  AdminOrderStatusPill,
} from "@/components/admin/AdminUi";
import { AdminField } from "@/components/admin/ui/AdminField";
import { AdminTextarea } from "@/components/admin/ui/AdminTextarea";
import {
  IconCalendar,
  IconClock,
  IconDelivery,
  IconMapPin,
  IconPickup,
  IconPhone,
  IconExternal,
  IconCash,
} from "@/components/admin/icons";
import { AdminOrderWorkflowActions } from "@/components/admin/AdminOrderWorkflowActions";
import type { OrderPlacedDisplay } from "@/components/admin/AdminOrderCard";
import {
  adminOrderPrepTimeLabel,
  formatAdminOrderBoardDateTime,
} from "@/lib/admin/admin-order-display";
import { AdminSheet, AdminSheetClose } from "./ui/AdminSheet";
import { formatAdminOrderQueueDisplayLabel } from "@/lib/admin/admin-order-sequential";
import {
  formatModifierLine,
  orderItemLineTotalCents,
} from "@/lib/admin/admin-print-receipt";
import { formatPriceCents } from "@/lib/format";
import { formatAdminDeliveryAddress } from "@/lib/ordering/format-admin-delivery";
import type { AdminOrderRow } from "@/lib/ordering/admin-orders";
import { adminPaymentBadgeLabel } from "@/lib/ordering/payment-labels";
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
  void placedDisplay;
  const titleId = useId();
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [orderSnapshot, setOrderSnapshot] = useState<AdminOrderRow | null>(
    null,
  );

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
    if (!open) {
      setRejectOpen(false);
      setRejectReason("");
    }
    setOrderSnapshot((prev) =>
      open ? prev : adminModalOrderSnapshotAfterExitComplete(false),
    );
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
  const queueLabel = formatAdminOrderQueueDisplayLabel(displayNumber);
  const boardDateSource =
    displayOrder.requested_time_type !== "asap" && displayOrder.requested_for
      ? displayOrder.requested_for
      : displayOrder.created_at;
  const boardDateTime = formatAdminOrderBoardDateTime(boardDateSource);
  const prepLabel = adminOrderPrepTimeLabel(displayOrder, nowMs);
  const itemCount = displayOrder.items.reduce(
    (sum, item) => sum + item.quantity,
    0,
  );
  const deliveryLine =
    displayOrder.fulfillment_type === "delivery"
      ? formatAdminDeliveryAddress(displayOrder)
      : null;
  const paymentMethodLabel = adminPaymentBadgeLabel({
    payment_method: displayOrder.payment_method,
    payment_status: displayOrder.payment_status,
  });
  const phone = displayOrder.customer_phone.replace(/[^+0-9]/g, "");
  const scheduled =
    displayOrder.requested_time_type !== "asap" && !!displayOrder.requested_for;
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
    void onPatch(displayOrder.id, {
      action: "reject",
      rejectionReason: trimmed,
    });
    setRejectOpen(false);
    setRejectReason("");
    handleClose();
  };

  const headerSlot = (
    <div className="min-w-0 overflow-hidden">
      <div className="flex items-center justify-between gap-2 bg-surface px-3 pt-2 sm:px-5">
        <h2
          id={titleId}
          className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1 text-base font-semibold leading-tight sm:text-base"
        >
          {queueLabel ? (
            <span className="shrink-0 text-[28px] font-bold tracking-tight tabular-nums text-ink">
              {queueLabel}
            </span>
          ) : null}
          <span className="inline-flex min-w-0 max-w-[5.5rem] items-center gap-1 text-ink sm:max-w-none">
            <FulfillmentIcon
              className="h-4 w-4 shrink-0 sm:h-5 sm:w-5"
              aria-hidden
            />
            <span className="truncate">{fulfillmentLabel}</span>
          </span>
          <span className="ml-auto">
            <AdminOrderStatusPill status={orderStatus} />
          </span>
        </h2>
        <AdminSheetClose title="" onClose={handleClose} />
      </div>
      <div className="border-b border-border bg-surface px-3 pb-3 pt-1 sm:px-5">
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-1.5 sm:gap-2">
          <p className="flex min-w-0 shrink items-center gap-1.5 overflow-hidden text-xs text-ink-muted">
            <AdminWebSourcePill />
            <span className="truncate font-medium tabular-nums text-ink">
              {displayOrder.order_number}
            </span>
          </p>
          <div className="flex flex-wrap items-center gap-1.5 text-xs tabular-nums text-ink-muted">
            <span className="inline-flex items-center gap-1">
              <IconCalendar className="h-3.5 w-3.5 shrink-0" aria-hidden />
              {scheduled && (
                <strong className="text-admin-accent">Scheduled</strong>
              )}
              {boardDateTime}
            </span>
            {prepLabel ? (
              <span className="inline-flex items-center gap-1 border-l border-border pl-1.5 text-ink">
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
      <AdminSheet
        open={open}
        variant="drawer"
        title={displayOrder.order_number}
        onClose={handleClose}
        onExitComplete={handleDetailExitComplete}
        headerSlot={headerSlot}
        footer={
          <div className="w-full min-w-0">
            <dl className="space-y-1 text-sm tabular-nums">
              <div className="flex justify-between text-ink-muted">
                <dt>Subtotal</dt>
                <dd>{formatPriceCents(displayOrder.subtotal_cents)}</dd>
              </div>
              {deliveryTotalLabel != null && (
                <div className="flex justify-between text-ink-muted">
                  <dt>Delivery fee</dt>
                  <dd>{deliveryTotalLabel}</dd>
                </div>
              )}
              <div className="flex items-center justify-between gap-3">
                <dt className="flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold text-ink">
                  <span className="text-lg">Total</span>
                  <span className="inline-flex items-center gap-1 rounded-lg bg-surface-muted px-2 py-1 text-xs font-medium">
                    {paymentMethodLabel === "Cash" ? (
                      <>
                        <IconCash
                          aria-hidden
                          className="size-5 text-ink-muted"
                        />
                        Cash
                      </>
                    ) : (
                      paymentMethodLabel
                    )}
                  </span>
                </dt>
                <dd className="text-2xl font-bold tracking-tight text-ink">
                  {formatPriceCents(displayOrder.total_cents)}
                </dd>
              </div>
            </dl>
            <div className="mt-3">
              <AdminOrderWorkflowActions
                key={JSON.stringify([
                  displayOrder.id,
                  displayOrder.status,
                  displayOrder.payment_status,
                  displayOrder.total_cents,
                ])}
                order={displayOrder}
                onPatch={onPatch}
                onPrint={onPrint}
                onReject={() => setRejectOpen(true)}
                layout="actionBar"
                className="w-full"
              />
            </div>
          </div>
        }
      >
        <div className="min-w-0 px-4 py-5 [overflow-wrap:anywhere] sm:px-5">
          <section aria-label="Customer">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-xl font-semibold tracking-tight">
                  {displayOrder.customer_name}
                </h3>
                {phone && (
                  <a
                    className="admin-focus-ring text-base font-medium text-admin-accent hover:underline"
                    href={`tel:${phone}`}
                  >
                    {displayOrder.customer_phone}
                  </a>
                )}
                {displayOrder.customer_email && (
                  <p className="text-sm text-ink-muted">
                    {displayOrder.customer_email}
                  </p>
                )}
              </div>
              {phone && (
                <a
                  href={`tel:${phone}`}
                  aria-label={`Call ${displayOrder.customer_name}`}
                  className="admin-focus-ring grid size-11 shrink-0 place-items-center rounded-full bg-admin-accent-soft text-admin-accent hover:bg-admin-accent-soft-strong"
                >
                  <IconPhone className="size-5" aria-hidden />
                </a>
              )}
            </div>
            {deliveryLine && (
              <div className="mt-4 flex items-start gap-2 rounded-xl bg-background px-3 py-2 text-sm">
                <IconMapPin
                  className="mt-1 size-4 shrink-0 text-ink-muted"
                  aria-hidden
                />
                <div className="min-w-0 flex-1 py-1">
                  <p className="font-semibold">{deliveryLine}</p>
                  {displayOrder.delivery_floor_notes && (
                    <p className="mt-1 text-ink-muted">
                      Floor / access: {displayOrder.delivery_floor_notes}
                    </p>
                  )}
                </div>
                <a
                  className="admin-focus-ring inline-flex min-h-11 shrink-0 items-center gap-1 font-semibold text-admin-accent"
                  target="_blank"
                  rel="noopener noreferrer"
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(deliveryLine)}`}
                >
                  Maps <IconExternal className="size-4" aria-hidden />
                </a>
              </div>
            )}
            {displayOrder.customer_notes && (
              <div className="mt-4 rounded-xl bg-amber-50 px-3 py-3 text-sm leading-relaxed text-amber-950">
                <strong>Note: </strong>
                {displayOrder.customer_notes}
              </div>
            )}
          </section>
          <section className="mt-6">
            <div className="flex items-baseline justify-between gap-2 border-b border-border pb-2">
              <h3 className="text-base font-semibold tracking-tight">
                Order details
              </h3>
              <span className="text-sm text-ink-muted">{itemCountLabel}</span>
            </div>
            <ul className="divide-y divide-border">
              {displayOrder.items.map((item) => (
                <li key={item.id} className="flex items-start gap-3 py-3.5">
                  <span className="min-w-8 shrink-0 rounded-lg bg-admin-accent-soft px-1.5 py-1 text-center text-sm font-bold tabular-nums text-admin-accent">
                    {item.quantity}×
                  </span>
                  <div className="min-w-0 flex-1 pt-0.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="font-medium">{item.name_snapshot}</p>
                      <p className="shrink-0 font-semibold tabular-nums">
                        {formatPriceCents(orderItemLineTotalCents(item))}
                      </p>
                    </div>
                    {item.modifiers.length > 0 && (
                      <ul className="mt-1 space-y-1 border-l-2 border-border pl-2 text-sm text-ink-muted">
                        {item.modifiers.map((mod, i) => (
                          <li key={i}>{formatModifierLine(mod)}</li>
                        ))}
                      </ul>
                    )}
                    {item.item_notes && (
                      <p className="mt-1 text-sm text-amber-900">
                        <span className="font-medium">Item note: </span>
                        {item.item_notes}
                      </p>
                    )}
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
      </AdminSheet>

      <AdminSheet
        open={open && rejectOpen}
        variant="confirmation"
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
      </AdminSheet>
    </>
  );
}
