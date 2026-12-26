import type { FulfillmentType, OrderStatus } from "@/lib/ordering/types";

export function customerStatusLabel(
  status: OrderStatus,
  fulfillment: FulfillmentType,
): string {
  switch (status) {
    case "pending":
      return "Wartet auf Bestätigung";
    case "confirmed":
      return "Bestätigt";
    case "preparing":
      return "In Zubereitung";
    case "ready":
      return fulfillment === "delivery"
        ? "Bereit für die Lieferung"
        : "Abholbereit";
    case "out_for_delivery":
      return "Unterwegs";
    case "completed":
      return "Abgeschlossen";
    case "cancelled":
      return "Storniert";
    default: {
      const _exhaustive: never = status;
      return _exhaustive;
    }
  }
}

export type AdminStatusGroup = "pending" | "active" | "done";

export function adminStatusGroup(status: OrderStatus): AdminStatusGroup {
  switch (status) {
    case "pending":
      return "pending";
    case "confirmed":
    case "preparing":
    case "ready":
    case "out_for_delivery":
      return "active";
    case "completed":
    case "cancelled":
      return "done";
    default: {
      const _exhaustive: never = status;
      return _exhaustive;
    }
  }
}

export function adminStatusLabel(status: OrderStatus): string {
  switch (status) {
    case "pending":
      return "Pending";
    case "confirmed":
      return "Preparing";
    case "preparing":
      return "Preparing";
    case "ready":
      return "Ready";
    case "out_for_delivery":
      return "Out for delivery";
    case "completed":
      return "Completed";
    case "cancelled":
      return "Cancelled";
    default: {
      const _exhaustive: never = status;
      return _exhaustive;
    }
  }
}

const allowedTransitions: Record<
  OrderStatus,
  readonly OrderStatus[]
> = {
  pending: ["preparing", "confirmed", "cancelled"],
  confirmed: ["preparing", "ready", "out_for_delivery", "completed", "cancelled"],
  preparing: ["ready", "out_for_delivery", "completed", "cancelled"],
  ready: ["completed", "cancelled"],
  out_for_delivery: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return allowedTransitions[from].includes(to);
}

export function nextStatusForFulfillment(
  fulfillment: FulfillmentType,
  action: "preparing" | "ready" | "complete",
): OrderStatus | null {
  if (action === "preparing") return "preparing";
  if (action === "ready") {
    return fulfillment === "delivery" ? "out_for_delivery" : "ready";
  }
  if (action === "complete") return "completed";
  return null;
}

export function parseOrderStatus(raw: string): OrderStatus | null {
  const values: OrderStatus[] = [
    "pending",
    "confirmed",
    "preparing",
    "ready",
    "out_for_delivery",
    "completed",
    "cancelled",
  ];
  return values.includes(raw as OrderStatus) ? (raw as OrderStatus) : null;
}