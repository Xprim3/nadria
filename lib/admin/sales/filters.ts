import { parseOrderStatus } from "@/lib/ordering/status";
import type { FulfillmentType, OrderStatus } from "@/lib/ordering/types";
import type { PaymentStatus } from "@/lib/ordering/payment-status";

export type SalesStatusFilter = "all" | OrderStatus;

export type SalesFulfillmentFilter = "all" | FulfillmentType;

export type SalesPaymentFilter = "all" | "paid" | "unpaid" | "pending" | "failed" | "refunded";

export function parseSalesStatusFilter(raw: string | null): SalesStatusFilter {
  if (!raw || raw === "all") return "all";
  const parsed = parseOrderStatus(raw);
  return parsed ?? "all";
}

export function parseSalesFulfillmentFilter(raw: string | null): SalesFulfillmentFilter {
  if (raw === "delivery" || raw === "pickup") return raw;
  return "all";
}

export function parseSalesPaymentFilter(raw: string | null): SalesPaymentFilter {
  const allowed: SalesPaymentFilter[] = [
    "all",
    "paid",
    "unpaid",
    "pending",
    "failed",
    "refunded",
  ];
  if (raw && allowed.includes(raw as SalesPaymentFilter)) {
    return raw as SalesPaymentFilter;
  }
  return "all";
}

export function matchesPaymentFilter(
  filter: SalesPaymentFilter,
  paymentMethod: string,
  paymentStatus: PaymentStatus | string | null | undefined,
): boolean {
  if (filter === "all") return true;
  const status = paymentStatus ?? "unpaid";
  if (filter === "paid") return status === "paid";
  if (filter === "unpaid") {
    return status === "unpaid" || (paymentMethod === "cash" && !paymentStatus);
  }
  if (filter === "pending") return status === "pending";
  if (filter === "failed") return status === "failed";
  if (filter === "refunded") {
    return status === "refunded" || status === "partially_refunded";
  }
  return true;
}

export function normalizeSearchQuery(raw: string | null | undefined): string {
  return (raw ?? "").trim().toLowerCase();
}

export function matchesSearchQuery(
  q: string,
  order: { order_number: string; customer_name: string; customer_phone: string },
): boolean {
  if (!q) return true;
  const hay = `${order.order_number} ${order.customer_name} ${order.customer_phone}`.toLowerCase();
  return hay.includes(q);
}