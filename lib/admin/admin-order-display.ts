import { formatElapsedSince } from "@/lib/admin/order-time";
import type { AdminOrderRow } from "@/lib/ordering/admin-orders";

export function formatAdminOrderBoardDateTime(iso: string) {
  const date = new Date(iso);
  const day = date.toLocaleString("en-GB", {
    timeZone: "Europe/Berlin",
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
  });
  const time = date.toLocaleString("en-GB", {
    timeZone: "Europe/Berlin",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  return `${day} ${time}`;
}

export function adminOrderPrepTimeLabel(order: AdminOrderRow, nowMs?: number) {
  if (order.estimated_minutes != null && order.estimated_minutes > 0) {
    return `~${order.estimated_minutes} min`;
  }
  if (nowMs != null) {
    const elapsed = formatElapsedSince(order.created_at, nowMs);
    if (elapsed !== "Just now") return elapsed;
  }
  return null;
}

export function adminOrderItemCountLabel(order: AdminOrderRow): string {
  const count = order.items.reduce((sum, item) => sum + item.quantity, 0);
  return count === 1 ? "1 item" : `${count} items`;
}

export function formatMobileOrderStamp(iso: string) {
  const date = new Date(iso);
  const time = date.toLocaleString("en-GB", {
    timeZone: "Europe/Berlin",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const day = date.toLocaleString("en-GB", {
    timeZone: "Europe/Berlin",
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
  });
  return `${time} - ${day}`;
}

export function adminOrderPaymentStateLabel(order: AdminOrderRow) {
  const status = order.payment_status ?? null;
  if (status === "paid") return "Paid";
  if (status === "refunded") return "Refunded";
  if (status === "partially_refunded") return "Partially refunded";
  if (status === "failed") return "Failed";
  if (status === "pending") return "Pending";
  return "Unpaid";
}

export function adminOrderRequestedTimeLabel(order: AdminOrderRow) {
  if (order.requested_time_type === "asap") return "ASAP";
  if (order.requested_for) {
    return new Date(order.requested_for).toLocaleString("en-GB", {
      timeZone: "Europe/Berlin",
      dateStyle: "short",
      timeStyle: "short",
    });
  }
  return "Scheduled";
}