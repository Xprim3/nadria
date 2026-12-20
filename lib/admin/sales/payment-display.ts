import type { AdminBadgeVariant } from "@/components/admin/ui/AdminBadge";
import { adminPaymentBadgeLabel } from "@/lib/ordering/payment-labels";

export function salesPaymentStatusLabel(
  paymentMethod: string,
  paymentStatus: string | null | undefined,
): string {
  const status = paymentStatus ?? "unpaid";
  if (status === "paid") return "Paid";
  if (status === "refunded") return "Refunded";
  if (status === "partially_refunded") return "Partially refunded";
  if (status === "failed") return "Failed";
  if (status === "pending") return "Pending";
  return "Unpaid";
}

export function salesPaymentStatusVariant(
  paymentMethod: string,
  paymentStatus: string | null | undefined,
): AdminBadgeVariant {
  const label = salesPaymentStatusLabel(paymentMethod, paymentStatus);
  if (label === "Paid") return "success";
  if (label === "Unpaid" || label === "Pending") return "warning";
  if (label === "Failed") return "danger";
  if (label === "Refunded" || label === "Partially refunded") return "info";
  return "neutral";
}

export function salesPaymentSummaryLabel(
  paymentMethod: string,
  paymentStatus: string | null | undefined,
): string {
  return adminPaymentBadgeLabel({
    payment_method: paymentMethod,
    payment_status: paymentStatus,
  });
}