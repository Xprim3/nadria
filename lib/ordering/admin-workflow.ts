import type { FulfillmentType, OrderStatus } from "@/lib/ordering/types";

export type AdminOrderAdvanceTarget = "preparing" | "ready" | "complete";

export function adminOrderPrimaryAdvanceTarget(
  status: OrderStatus,
): AdminOrderAdvanceTarget | null {
  if (status === "confirmed" || status === "preparing") {
    return "ready";
  }
  if (status === "ready" || status === "out_for_delivery") {
    return "complete";
  }
  return null;
}

export function adminOrderPrimaryActionLabel(
  status: OrderStatus,
  fulfillment: FulfillmentType,
): string | null {
  if (status === "confirmed" || status === "preparing") {
    return fulfillment === "delivery" ? "Out for delivery" : "Ready for pickup";
  }
  if (status === "ready" || status === "out_for_delivery") {
    return "Finish";
  }
  return null;
}

export function adminOrderShowAcceptAction(status: OrderStatus): boolean {
  return status === "pending";
}

export function adminOrderShowRejectAction(status: OrderStatus): boolean {
  return status === "pending";
}