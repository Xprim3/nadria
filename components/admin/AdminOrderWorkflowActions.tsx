"use client";

import { useState, type ReactNode } from "react";
import { AdminSheet } from "./ui/AdminSheet";
import { AdminButton } from "./ui/AdminButton";
import { formatPriceCents } from "@/lib/format";
import {
  IconCheck,
  IconDelivery,
  IconPickup,
  IconPrint,
  IconXMark,
} from "@/components/admin/icons";
import {
  adminOrderPrimaryAdvanceTarget,
  adminOrderPrimaryTileActionLabel,
  adminOrderShowAcceptAction,
  adminOrderShowRejectAction,
} from "@/lib/ordering/admin-workflow";
import { needsCashConfirmation } from "@/lib/ordering/order-status-payment";
import type { AdminOrderRow } from "@/lib/ordering/admin-orders";

export type AdminOrderWorkflowActionsLayout = "default" | "actionBar";

function PosActionTile({
  label,
  icon,
  onClick,
  tone,
  className,
  ariaLabel,
}: {
  label?: string;
  icon: ReactNode;
  onClick: (e: React.MouseEvent) => void;
  tone: "print" | "reject" | "primary" | "finish";
  className?: string;
  ariaLabel?: string;
}) {
  const toneClass = (() => {
    switch (tone) {
      case "print":
        return "border-border-strong bg-surface text-ink hover:bg-surface-muted";
      case "reject":
        return "border-status-danger-border bg-surface text-status-danger-text hover:bg-status-danger-bg/40";
      case "primary":
        return "border-transparent bg-admin-accent text-surface hover:bg-admin-accent-hover";
      case "finish":
        return "border-transparent bg-emerald-800 text-white hover:bg-emerald-900";
      default: {
        const _exhaustive: never = tone;
        return _exhaustive;
      }
    }
  })();

  return (
    <button
      type="button"
      aria-label={ariaLabel ?? label}
      title={label ?? ariaLabel}
      onClick={onClick}
      className={[
        "inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border px-2 touch-manipulation admin-focus-ring disabled:cursor-not-allowed disabled:opacity-60",
        toneClass,
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <span className="flex h-5 w-5 items-center justify-center [&>svg]:h-[18px] [&>svg]:w-[18px]">
        {icon}
      </span>
      {label ? (
        <span className="text-sm font-semibold leading-none">{label}</span>
      ) : null}
    </button>
  );
}

export function AdminOrderWorkflowActions({
  order,
  onPatch,
  onPrint,
  onReject,
  className,
  layout = "default",
}: {
  order: AdminOrderRow;
  onPatch: (id: string, body: Record<string, unknown>) => Promise<void>;
  onPrint: (order: AdminOrderRow) => void;
  onReject: () => void;
  size?: "sm" | "md";
  className?: string;
  layout?: AdminOrderWorkflowActionsLayout;
}) {
  const [confirmCash, setConfirmCash] = useState(false);
  const printTile = (
    <PosActionTile
      tone="print"
      icon={<IconPrint />}
      ariaLabel="Print"
      className="h-[52px] w-12"
      onClick={(e) => {
        e.stopPropagation();
        onPrint(order);
      }}
    />
  );

  const rejectTile = adminOrderShowRejectAction(order.status) ? (
    <PosActionTile
      tone="reject"
      label="Reject"
      icon={<IconXMark />}
      className="h-[52px] flex-1"
      onClick={(e) => {
        e.stopPropagation();
        onReject();
      }}
    />
  ) : null;

  const advanceTarget = adminOrderPrimaryAdvanceTarget(order.status);
  const tileLabel = adminOrderPrimaryTileActionLabel(
    order.status,
    order.fulfillment_type,
  );

  const primaryTile = (() => {
    if (adminOrderShowAcceptAction(order.status)) {
      return (
        <PosActionTile
          tone="primary"
          label="Accept"
          icon={<IconCheck />}
          className="h-[52px] flex-[1.4]"
          onClick={(e) => {
            e.stopPropagation();
            void onPatch(order.id, { action: "accept" });
          }}
        />
      );
    }
    if (advanceTarget && tileLabel) {
      const isFinish =
        order.status === "ready" || order.status === "out_for_delivery";
      const AdvanceIcon =
        order.status === "confirmed" || order.status === "preparing"
          ? order.fulfillment_type === "delivery"
            ? IconDelivery
            : IconPickup
          : IconCheck;
      return (
        <PosActionTile
          tone={isFinish ? "finish" : "primary"}
          label={tileLabel}
          icon={<AdvanceIcon />}
          className="h-[52px] flex-[1.4]"
          onClick={(e) => {
            e.stopPropagation();
            const cashReceived =
              isFinish &&
              needsCashConfirmation(order.payment_method, order.payment_status);
            if (cashReceived) {
              setConfirmCash(true);
              return;
            }
            void onPatch(order.id, {
              action: "advance",
              target: advanceTarget,
              cashReceived,
            });
          }}
        />
      );
    }
    return null;
  })();

  const tiles = (
    <div className="flex items-center justify-end gap-2">
      <AdminSheet
        variant="confirmation"
        title="Confirm cash payment"
        open={confirmCash}
        onClose={() => setConfirmCash(false)}
        footer={
          <>
            <AdminButton
              className="flex-1"
              onClick={() => setConfirmCash(false)}
            >
              Cancel
            </AdminButton>
            <AdminButton
              variant="primary"
              className="flex-1 !bg-emerald-800 whitespace-nowrap"
              onClick={() => {
                if (
                  !confirmCash ||
                  advanceTarget !== "complete" ||
                  !needsCashConfirmation(
                    order.payment_method,
                    order.payment_status,
                  )
                )
                  return;
                setConfirmCash(false);
                void onPatch(order.id, {
                  action: "advance",
                  target: advanceTarget,
                  cashReceived: true,
                });
              }}
            >
              Cash received
            </AdminButton>
          </>
        }
      >
        <div className="text-center">
          <p className="text-sm font-medium">
            {order.order_number} ·{" "}
            {order.fulfillment_type === "pickup" ? "Pickup" : "Delivery"}
          </p>
          <p className="my-2 text-4xl font-semibold tracking-tight">
            {formatPriceCents(order.total_cents)}
          </p>
          <p className="text-sm text-ink-muted">
            Have you received the full amount in cash? This completes the order.
          </p>
        </div>
      </AdminSheet>
      {printTile}
      {rejectTile || primaryTile ? (
        <>
          <div className="flex min-w-0 flex-1 items-center gap-2">
            {rejectTile}
            {primaryTile}
          </div>
        </>
      ) : null}
    </div>
  );

  if (layout === "actionBar") {
    return className ? <div className={className}>{tiles}</div> : tiles;
  }

  return className ? <div className={className}>{tiles}</div> : tiles;
}
