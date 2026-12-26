export type PaymentStatus =
  | "unpaid"
  | "pending"
  | "paid"
  | "failed"
  | "refunded"
  | "partially_refunded";

export type AdminPaymentFields = {
  payment_status?: PaymentStatus | null;
  refunded_cents?: number | null;
};

/** Cash and legacy rows without payment_status always surface in admin/POS. */
export function isOrderVisibleInAdminQueues(order: {
  payment_method: string;
  payment_status?: PaymentStatus | string | null;
}): boolean {
  if (order.payment_method !== "paypal") return true;
  const status = order.payment_status ?? "unpaid";
  return status !== "pending" && status !== "failed";
}

export function adminPendingCountsTowardAlert(order: {
  status: string;
  payment_method: string;
  payment_status?: PaymentStatus | string | null;
}): boolean {
  if (order.status !== "pending") return false;
  return isOrderVisibleInAdminQueues(order);
}