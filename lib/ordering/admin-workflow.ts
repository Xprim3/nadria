import type { FulfillmentType, OrderStatus } from "@/lib/ordering/types";

export type AdminOrderAdvanceTarget = "preparing" | "ready" | "complete";

export function adminOrderPrimaryAdvanceTarget(
  status: OrderStatus,
): AdminOrderAdvanceTarget | null {
  if (status === "confirmed" || status === "preparing") {
    return "complete";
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

/** Short labels for OlaClick-style POS action tiles. */
export function adminOrderPrimaryTileActionLabel(
  status: OrderStatus,
  fulfillment: FulfillmentType,
): string | null {
  if (status === "confirmed" || status === "preparing") {
    return fulfillment === "delivery" ? "Delivery" : "Ready";
  }
  if (status === "ready" || status === "out_for_delivery") {
    return "Finish";
  }
  return null;
}

/** POS tile order: print, optional reject, then primary workflow action. */
export function adminOrderWorkflowTileKinds(
  status: OrderStatus,
): readonly ("print" | "reject" | "primary")[] {
  const kinds: ("print" | "reject" | "primary")[] = ["print"];
  if (adminOrderShowRejectAction(status)) {
    kinds.push("reject");
  }
  if (
    adminOrderShowAcceptAction(status) ||
    adminOrderPrimaryAdvanceTarget(status) != null
  ) {
    kinds.push("primary");
  }
  return kinds;
}

export function adminOrderShowAcceptAction(status: OrderStatus): boolean {
  return status === "pending";
}

export function adminOrderShowRejectAction(status: OrderStatus): boolean {
  return status === "pending";
}