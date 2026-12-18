import type { AdminOrderRow } from "@/lib/ordering/admin-orders";
import type { OrderStatus } from "@/lib/ordering/types";

export type PosOrderBuckets = {
  pending: AdminOrderRow[];
  inKitchen: AdminOrderRow[];
  readyDelivery: AdminOrderRow[];
  completedCancelledToday: AdminOrderRow[];
};

function isInKitchen(status: OrderStatus): boolean {
  return status === "confirmed" || status === "preparing";
}

function isReadyDelivery(status: OrderStatus): boolean {
  return status === "ready" || status === "out_for_delivery";
}

function isCompletedCancelled(status: OrderStatus): boolean {
  return status === "completed" || status === "cancelled";
}

/** Split admin orders into Live POS columns (API already limits done rows to today). */
export function groupOrdersForPos(orders: AdminOrderRow[]): PosOrderBuckets {
  const pending: AdminOrderRow[] = [];
  const inKitchen: AdminOrderRow[] = [];
  const readyDelivery: AdminOrderRow[] = [];
  const completedCancelledToday: AdminOrderRow[] = [];

  for (const order of orders) {
    const status = order.status;
    if (status === "pending") {
      pending.push(order);
    } else if (isInKitchen(status)) {
      inKitchen.push(order);
    } else if (isReadyDelivery(status)) {
      readyDelivery.push(order);
    } else if (isCompletedCancelled(status)) {
      completedCancelledToday.push(order);
    }
  }

  return { pending, inKitchen, readyDelivery, completedCancelledToday };
}

export type PosMobileFilter =
  | "all_active"
  | "pending"
  | "in_kitchen"
  | "ready"
  | "completed";

export function filterPosOrdersForMobile(
  buckets: PosOrderBuckets,
  filter: PosMobileFilter,
): AdminOrderRow[] {
  switch (filter) {
    case "pending":
      return buckets.pending;
    case "in_kitchen":
      return buckets.inKitchen;
    case "ready":
      return buckets.readyDelivery;
    case "completed":
      return buckets.completedCancelledToday;
    case "all_active":
      return [
        ...buckets.pending,
        ...buckets.inKitchen,
        ...buckets.readyDelivery,
      ];
    default: {
      const _exhaustive: never = filter;
      return _exhaustive;
    }
  }
}

export function posActiveCount(buckets: PosOrderBuckets): number {
  return (
    buckets.pending.length +
    buckets.inKitchen.length +
    buckets.readyDelivery.length
  );
}