import type { OrderStatus } from "@/lib/ordering/types";

export function needsCashConfirmation(method: string, status?: string | null) {
  return method === "cash" && (status ?? "unpaid") === "unpaid";
}

export function canFinishOrder(current: OrderStatus, method: string,
  payment: string | null, cashReceived: boolean) {
  if (current !== "ready" && current !== "out_for_delivery") return false;
  return payment === "paid" || payment === "partially_refunded" ||
    (cashReceived && needsCashConfirmation(method, payment));
}
