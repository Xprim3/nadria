"use client";

import type { ReactNode } from "react";
import { AdminButton } from "@/components/admin/AdminUi";
import type { AdminOrderRow } from "@/lib/ordering/admin-orders";

export function AdminOrderWorkflowActions({
  order,
  onPatch,
  onPrint,
  onReject,
  size = "md",
  className,
}: {
  order: AdminOrderRow;
  onPatch: (id: string, body: Record<string, unknown>) => Promise<void>;
  onPrint: (order: AdminOrderRow) => void;
  onReject: () => void;
  size?: "sm" | "md";
  className?: string;
}) {
  const isPending = order.status === "pending";
  const buttonSize = size === "sm" ? "sm" : "md";
  const actionClass =
    size === "sm" ? "" : "min-w-[5.5rem] flex-1 sm:flex-none";

  const wrap = (node: ReactNode) =>
    className ? <div className={className}>{node}</div> : node;

  return wrap(
    <>
      {isPending ? (
        <>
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
        </>
      ) : null}
      {order.status === "confirmed" ? (
        <AdminButton
          variant="primary"
          size={buttonSize}
          className={actionClass}
          onClick={(e) => {
            e.stopPropagation();
            void onPatch(order.id, { action: "advance", target: "preparing" });
          }}
        >
          Preparing
        </AdminButton>
      ) : null}
      {order.status === "preparing" ? (
        <AdminButton
          variant="primary"
          size={buttonSize}
          className={actionClass}
          onClick={(e) => {
            e.stopPropagation();
            void onPatch(order.id, { action: "advance", target: "ready" });
          }}
        >
          {order.fulfillment_type === "delivery" ? "Out for delivery" : "Ready"}
        </AdminButton>
      ) : null}
      {order.status === "ready" || order.status === "out_for_delivery" ? (
        <AdminButton
          variant="primary"
          size={buttonSize}
          className={actionClass}
          onClick={(e) => {
            e.stopPropagation();
            void onPatch(order.id, { action: "advance", target: "complete" });
          }}
        >
          Finish
        </AdminButton>
      ) : null}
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
    </>,
  );
}