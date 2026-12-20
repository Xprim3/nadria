"use client";

import type { ReactNode } from "react";
import { AdminButton } from "@/components/admin/AdminUi";
import {
  adminOrderPrimaryActionLabel,
  adminOrderPrimaryAdvanceTarget,
  adminOrderShowAcceptAction,
  adminOrderShowRejectAction,
} from "@/lib/ordering/admin-workflow";
import type { AdminOrderRow } from "@/lib/ordering/admin-orders";

export type AdminOrderWorkflowActionsLayout = "default" | "actionBar";

export function AdminOrderWorkflowActions({
  order,
  onPatch,
  onPrint,
  onReject,
  size = "md",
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
  const buttonSize = size === "sm" ? "sm" : "md";
  const actionClass =
    size === "sm" ? "shrink-0" : "min-w-[5.5rem] flex-1 sm:flex-none";

  const printButton = (
    <AdminButton
      variant="secondary"
      size={buttonSize}
      className={actionClass}
      onClick={(e) => {
        e.stopPropagation();
        onPrint(order);
      }}
    >
      Print
    </AdminButton>
  );

  const rejectButton = adminOrderShowRejectAction(order.status) ? (
    <AdminButton
      variant={size === "sm" ? "dangerSoft" : "danger"}
      size={buttonSize}
      className={actionClass}
      onClick={(e) => {
        e.stopPropagation();
        onReject();
      }}
    >
      Reject
    </AdminButton>
  ) : null;

  const advanceTarget = adminOrderPrimaryAdvanceTarget(order.status);
  const advanceLabel = adminOrderPrimaryActionLabel(
    order.status,
    order.fulfillment_type,
  );

  const primaryWorkflowButton = (() => {
    if (adminOrderShowAcceptAction(order.status)) {
      return (
        <AdminButton
          variant="primary"
          size={buttonSize}
          className={actionClass}
          onClick={(e) => {
            e.stopPropagation();
            void onPatch(order.id, { action: "accept" });
          }}
        >
          Accept
        </AdminButton>
      );
    }
    if (advanceTarget && advanceLabel) {
      return (
        <AdminButton
          variant="primary"
          size={buttonSize}
          className={actionClass}
          onClick={(e) => {
            e.stopPropagation();
            void onPatch(order.id, { action: "advance", target: advanceTarget });
          }}
        >
          {advanceLabel}
        </AdminButton>
      );
    }
    return null;
  })();

  const wrap = (node: ReactNode) =>
    className ? <div className={className}>{node}</div> : node;

  if (layout === "actionBar") {
    return wrap(
      <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
        {printButton}
        <span className="mx-0.5 h-7 w-px shrink-0 bg-border" aria-hidden />
        <div className="flex min-w-0 flex-1 items-center justify-end gap-1.5">
          {rejectButton}
          {primaryWorkflowButton}
        </div>
      </div>,
    );
  }

  return wrap(
    <>
      {adminOrderShowAcceptAction(order.status) ? (
        <>
          {primaryWorkflowButton}
          {rejectButton}
        </>
      ) : null}
      {!adminOrderShowAcceptAction(order.status) ? primaryWorkflowButton : null}
      {printButton}
    </>,
  );
}