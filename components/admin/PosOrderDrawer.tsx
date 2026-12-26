"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import {
  AdminButton,
  AdminModal,
  AdminModalActions,
  AdminNoteBlock,
  AdminOrderStatusPill,
} from "@/components/admin/AdminUi";
import { IconPrint } from "@/components/admin/icons";
import { AdminField } from "@/components/admin/ui/AdminField";
import { AdminTextarea } from "@/components/admin/ui/AdminTextarea";
import { formatPriceCents } from "@/lib/format";
import { formatElapsedSince } from "@/lib/admin/order-time";
import { formatAdminDeliveryAddress } from "@/lib/ordering/format-admin-delivery";
import { adminPaymentBadgeLabel } from "@/lib/ordering/payment-labels";
import type { AdminOrderRow } from "@/lib/ordering/admin-orders";
import type { OrderStatus } from "@/lib/ordering/types";

const DRAWER_MS = 240;

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function orderTimeLabel(order: AdminOrderRow) {
  if (order.requested_time_type === "asap") return "ASAP";
  if (!order.requested_for) return "Scheduled";
  return new Date(order.requested_for).toLocaleString("en-GB", {
    timeZone: "Europe/Berlin",
    dateStyle: "short",
    timeStyle: "short",
  });
}

function primaryActionLabel(order: AdminOrderRow) {
  switch (order.status) {
    case "pending":
      return "Accept";
    case "confirmed":
      return "Preparing";
    case "preparing":
      return order.fulfillment_type === "delivery" ? "Out for delivery" : "Ready";
    case "ready":
    case "out_for_delivery":
      return "Finish";
    case "completed":
    case "cancelled":
      return null;
    default: {
      const _exhaustive: never = order.status;
      return _exhaustive;
    }
  }
}

function primaryActionBody(order: AdminOrderRow): Record<string, unknown> | null {
  switch (order.status) {
    case "pending":
      return { action: "accept" };
    case "confirmed":
      return { action: "advance", target: "preparing" };
    case "preparing":
      return { action: "advance", target: "ready" };
    case "ready":
    case "out_for_delivery":
      return { action: "advance", target: "complete" };
    case "completed":
    case "cancelled":
      return null;
    default: {
      const _exhaustive: never = order.status;
      return _exhaustive;
    }
  }
}

export function PosOrderDrawer({
  order,
  nowMs,
  onClose,
  onPatch,
  onPrint,
}: {
  order: AdminOrderRow | null;
  nowMs: number;
  onClose: () => void;
  onPatch: (id: string, body: Record<string, unknown>) => Promise<void>;
  onPrint: (order: AdminOrderRow) => void;
}) {
  const titleId = useId();
  const panelRef = useRef<HTMLElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const [shown, setShown] = useState<AdminOrderRow | null>(order);
  const [mounted, setMounted] = useState(false);
  const [entered, setEntered] = useState(false);
  const [busy, setBusy] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const isClient = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const open = order != null;

  useEffect(() => {
    if (order) setShown(order);
  }, [order]);

  useEffect(() => {
    if (!open) {
      setEntered(false);
      setRejectOpen(false);
      setRejectReason("");
      const delay = prefersReducedMotion() ? 0 : DRAWER_MS;
      const timer = window.setTimeout(() => setMounted(false), delay);
      return () => window.clearTimeout(timer);
    }

    setMounted(true);
    const frame = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => setEntered(true));
    });
    return () => window.cancelAnimationFrame(frame);
  }, [open]);

  useEffect(() => {
    if (!mounted) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [mounted]);

  useEffect(() => {
    if (!mounted) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !rejectOpen) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mounted, onClose, rejectOpen]);

  useEffect(() => {
    if (!open) return;
    restoreFocusRef.current = document.activeElement as HTMLElement | null;
    return () => {
      restoreFocusRef.current?.focus();
    };
  }, [open]);

  useEffect(() => {
    if (!mounted || !shown) return;
    panelRef.current?.focus();
  }, [mounted, shown]);

  if (!isClient || !mounted || !shown) return null;

  const deliveryLine =
    shown.fulfillment_type === "delivery"
      ? formatAdminDeliveryAddress(shown)
      : null;
  const paymentLabel = adminPaymentBadgeLabel({
    payment_method: shown.payment_method,
    payment_status: shown.payment_status,
  });
  const actionLabel = primaryActionLabel(shown);
  const actionBody = primaryActionBody(shown);

  const runPatch = async (body: Record<string, unknown>) => {
    setBusy(true);
    try {
      await onPatch(shown.id, body);
    } finally {
      setBusy(false);
    }
  };

  const submitReject = () => {
    const trimmed = rejectReason.trim();
    if (!trimmed) return;
    void runPatch({ action: "reject", rejectionReason: trimmed });
    setRejectOpen(false);
    setRejectReason("");
  };

  return createPortal(
    <div className="fixed inset-0 z-40">
      <button
        type="button"
        aria-label="Close order details"
        onClick={onClose}
        className={[
          "absolute inset-0 bg-[#1c1917]/40 transition-opacity duration-200 ease-out motion-reduce:transition-none",
          entered ? "opacity-100" : "opacity-0",
        ].join(" ")}
      />
      <aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={[
          "absolute inset-y-0 right-0 flex w-full max-w-md flex-col border-l border-[#e7e5e4] bg-white shadow-2xl outline-none transition-transform duration-200 ease-out motion-reduce:transition-none sm:max-w-[28rem]",
          entered ? "translate-x-0" : "translate-x-full",
        ].join(" ")}
      >
        <header className="flex items-start justify-between gap-3 border-b border-[#e7e5e4] px-4 py-3">
          <div className="min-w-0">
            <p id={titleId} className="truncate text-lg font-semibold tabular-nums text-[#1c1917]">
              {shown.order_number}
            </p>
            <p className="mt-0.5 text-xs tabular-nums text-[#57534e]">
              {formatElapsedSince(shown.created_at, nowMs)}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <AdminOrderStatusPill status={shown.status as OrderStatus} />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close order details"
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-[#57534e] hover:bg-stone-100 admin-focus-ring"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </header>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-[#57534e]">Fulfillment</dt>
              <dd className="mt-0.5 font-semibold text-[#1c1917]">
                {shown.fulfillment_type === "pickup" ? "Pickup" : "Delivery"}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-[#57534e]">Time</dt>
              <dd className="mt-0.5 font-medium tabular-nums text-[#1c1917]">
                {orderTimeLabel(shown)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-[#57534e]">Payment</dt>
              <dd className="mt-0.5 font-medium text-[#1c1917]">{paymentLabel}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-[#57534e]">Total</dt>
              <dd className="mt-0.5 text-base font-semibold tabular-nums text-[#1c1917]">
                {formatPriceCents(shown.total_cents)}
              </dd>
            </div>
          </dl>

          <div className="border-t border-[#e7e5e4] pt-3">
            <p className="text-sm font-semibold text-[#1c1917]">{shown.customer_name}</p>
            <a
              href={`tel:${shown.customer_phone}`}
              className="inline-flex min-h-11 items-center font-medium tabular-nums text-[#6e1919] underline-offset-2 hover:underline"
            >
              {shown.customer_phone}
            </a>
            {deliveryLine ? (
              <p className="text-sm leading-snug text-[#57534e]">{deliveryLine}</p>
            ) : null}
            {shown.delivery_floor_notes ? (
              <p className="mt-1 text-sm text-[#57534e]">
                Floor / access: {shown.delivery_floor_notes}
              </p>
            ) : null}
          </div>

          <ul className="space-y-2 border-t border-[#e7e5e4] pt-3 text-sm text-[#1c1917]">
            {shown.items.map((item) => (
              <li key={item.id} className="flex gap-2.5">
                <span className="w-9 shrink-0 font-medium tabular-nums">{item.quantity}×</span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium leading-snug">{item.name_snapshot}</p>
                  {item.modifiers.length > 0 ? (
                    <p className="mt-0.5 text-[#57534e]">
                      {item.modifiers.map((modifier) => `+ ${modifier.option_name_snapshot}`).join(" · ")}
                    </p>
                  ) : null}
                  {item.item_notes ? (
                    <p className="mt-0.5 text-[#57534e]">Note: {item.item_notes}</p>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>

          {shown.customer_notes ? (
            <AdminNoteBlock>
              <span className="font-medium text-[#1c1917]">Note:</span> {shown.customer_notes}
            </AdminNoteBlock>
          ) : null}

          {shown.rejection_reason ? (
            <p className="text-sm text-[#57534e]">
              <span className="font-medium text-[#1c1917]">Rejection reason:</span>{" "}
              {shown.rejection_reason}
            </p>
          ) : null}
        </div>

        <footer className="flex items-center gap-2 border-t border-[#e7e5e4] px-4 py-3">
          {shown.status === "pending" ? (
            <AdminButton
              variant="danger"
              className="min-w-0 flex-1"
              disabled={busy}
              onClick={() => setRejectOpen(true)}
            >
              Reject
            </AdminButton>
          ) : null}
          {actionLabel && actionBody ? (
            <AdminButton
              variant="primary"
              className="min-w-0 flex-1"
              pending={busy}
              onClick={() => void runPatch(actionBody)}
            >
              {actionLabel}
            </AdminButton>
          ) : null}
          <button
            type="button"
            aria-label="Print"
            title="Print"
            disabled={busy}
            onClick={() => onPrint(shown)}
            className="ml-auto inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-control border border-border-strong bg-surface text-ink touch-manipulation hover:bg-surface-muted admin-focus-ring disabled:cursor-not-allowed disabled:opacity-60 sm:h-[38px] sm:w-[38px]"
          >
            <IconPrint className="h-5 w-5 shrink-0" />
          </button>
        </footer>
      </aside>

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
            confirmDisabled={!rejectReason.trim() || busy}
          />
        }
      >
        <AdminField label="Reason" id="pos-reject-reason">
          <AdminTextarea
            id="pos-reject-reason"
            className="min-h-[100px]"
            value={rejectReason}
            onChange={(event) => setRejectReason(event.target.value)}
            placeholder="Example: We are closed for delivery tonight."
          />
        </AdminField>
      </AdminModal>
    </div>,
    document.body,
  );
}
