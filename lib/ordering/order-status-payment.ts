import type { OrderStatus } from "@/lib/ordering/types";

const REFUND_LOCKED_STATUSES = new Set(["refunded", "partially_refunded"]);

/** Statuses that imply the customer has paid (delivery handed off or pickup collected). */
export function shouldAutoMarkOrderPaidOnStatus(nextStatus: OrderStatus): boolean {
  return (
    nextStatus === "completed" ||
    nextStatus === "ready" ||
    nextStatus === "out_for_delivery"
  );
}

export function resolvePaymentStatusAfterOrderAdvance(
  nextStatus: OrderStatus,
  currentPaymentStatus: string | null | undefined,
): string | null {
  if (!shouldAutoMarkOrderPaidOnStatus(nextStatus)) {
    return null;
  }
  const current = currentPaymentStatus ?? "unpaid";
  if (REFUND_LOCKED_STATUSES.has(current)) {
    return null;
  }
  return "paid";
}