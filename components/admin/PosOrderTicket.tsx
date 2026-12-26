"use client";

import { AdminOrderStatusPill } from "@/components/admin/AdminUi";
import { formatPriceCents } from "@/lib/format";
import { formatElapsedSince } from "@/lib/admin/order-time";
import type { AdminOrderRow } from "@/lib/ordering/admin-orders";
import type { OrderStatus } from "@/lib/ordering/types";

function ticketTimeLabel(order: AdminOrderRow) {
  if (order.requested_time_type === "asap") return "ASAP";
  if (!order.requested_for) return "Scheduled";
  return new Date(order.requested_for).toLocaleString("en-GB", {
    timeZone: "Europe/Berlin",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function ticketItemSummary(order: AdminOrderRow) {
  if (order.items.length === 0) return "No items";
  return order.items
    .map((item) => `${item.quantity}× ${item.name_snapshot}`)
    .join(", ");
}

export function PosOrderTicket({
  order,
  nowMs,
  selected,
  onOpen,
}: {
  order: AdminOrderRow;
  nowMs: number;
  selected: boolean;
  onOpen: (orderId: string) => void;
}) {
  const pending = order.status === "pending";
  const fulfillment = order.fulfillment_type === "pickup" ? "Pickup" : "Delivery";
  const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-expanded={selected}
      onClick={() => onOpen(order.id)}
      className={[
        "flex w-full min-w-0 flex-col gap-1 rounded-xl border px-3 py-2.5 text-left touch-manipulation admin-focus-ring",
        pending
          ? "border-[#6e1919]/35 bg-[#fdf2f2]"
          : "border-[#e7e5e4] bg-white hover:bg-stone-50",
        selected ? "ring-2 ring-[#6e1919] ring-offset-1" : "",
      ].join(" ")}
    >
      <span className="flex items-start justify-between gap-2">
        <span className="min-w-0 truncate text-sm font-semibold tabular-nums text-[#1c1917]">
          {order.order_number}
        </span>
        <AdminOrderStatusPill status={order.status as OrderStatus} />
      </span>
      <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#57534e]">
        <span className="font-medium text-[#1c1917]">{fulfillment}</span>
        <span className="tabular-nums">{ticketTimeLabel(order)}</span>
        <span className="tabular-nums">{formatElapsedSince(order.created_at, nowMs)}</span>
      </span>
      <span className="truncate text-sm font-medium text-[#1c1917]">
        {order.customer_name}
      </span>
      <span className="truncate text-xs text-[#57534e]">{ticketItemSummary(order)}</span>
      <span className="flex items-center justify-between gap-2 text-xs text-[#57534e]">
        <span>
          {itemCount} {itemCount === 1 ? "item" : "items"}
          {order.customer_notes ? " · Note" : ""}
        </span>
        <span className="text-sm font-semibold tabular-nums text-[#1c1917]">
          {formatPriceCents(order.total_cents)}
        </span>
      </span>
    </button>
  );
}
