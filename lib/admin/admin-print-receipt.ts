import { formatOrderPlacedBerlin } from "@/lib/admin/order-time";
import { formatPriceCents } from "@/lib/format";
import type { AdminOrderItem, AdminOrderRow } from "@/lib/ordering/admin-orders";
import { formatAdminDeliveryAddress } from "@/lib/ordering/format-admin-delivery";
import { adminStatusLabel } from "@/lib/ordering/status";
import type { FulfillmentType } from "@/lib/ordering/types";

export const A4_ORDER_RECEIPT_PRINT_ROOT_ID = "a4-order-receipt";
export const ADMIN_PRINT_RECEIPT_PORTAL_ID = "admin-print-receipt-portal";
export const ADMIN_PRINT_RECEIPT_HOST_ID = "admin-print-receipt-host";

export const RECEIPT_RESTAURANT = {
  name: "Pizzeria Adria",
  addressLine: "Koblenzer Str. 1F",
  cityLine: "54293 Trier",
  phone: "+49 651 966 45 88",
} as const;

export function formatReceiptDateTimeBerlin(iso: string): string {
  return new Date(iso).toLocaleString("de-DE", {
    timeZone: "Europe/Berlin",
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function receiptFulfillmentHeadline(
  fulfillment: FulfillmentType,
): string {
  return fulfillment === "pickup" ? "PICKUP" : "DELIVERY";
}

export function receiptFulfillmentLabel(fulfillment: FulfillmentType): string {
  return fulfillment === "pickup" ? "Pickup" : "Delivery";
}

export function receiptPaymentLabel(
  paymentMethod: string,
  paymentStatus?: string | null,
): string {
  if (paymentStatus === "refunded") return "Refunded";
  if (paymentStatus === "partially_refunded") return "Partially refunded";
  if (paymentMethod === "cash") return "Cash";
  if (paymentMethod === "paypal") {
    if (paymentStatus === "paid") return "Paid · PayPal/Card";
    return "PayPal";
  }
  if (paymentMethod === "card") return "Card";
  return paymentMethod;
}

/** Large centered headline on the printed receipt (payment type / status). */
export function receiptPaymentBannerHeadline(
  paymentMethod: string,
  paymentStatus?: string | null,
): string {
  if (paymentStatus === "refunded") return "Refunded";
  if (paymentStatus === "partially_refunded") return "Partially Refunded";
  if (paymentMethod === "cash") return "Cash Payment";
  if (paymentMethod === "card") return "Card Payment";
  if (paymentMethod === "paypal") {
    if (paymentStatus === "paid") return "Paid Online";
    if (paymentStatus === "pending") return "Payment Pending";
    if (paymentStatus === "failed") return "Payment Failed";
    return "Paid Online";
  }
  return paymentMethod;
}

/** Fulfillment type and time under the payment banner (no ASAP / estimated filler). */
export function receiptFulfillmentTimeLine(order: AdminOrderRow): string {
  const typeLabel = receiptFulfillmentLabel(order.fulfillment_type);
  if (order.estimated_minutes != null && order.estimated_minutes > 0) {
    return `${typeLabel} · ${order.estimated_minutes} min`;
  }
  if (order.requested_time_type !== "asap" && order.requested_for) {
    const when = new Date(order.requested_for).toLocaleString("de-DE", {
      timeZone: "Europe/Berlin",
      dateStyle: "short",
      timeStyle: "short",
    });
    return `${typeLabel} · ${when}`;
  }
  return typeLabel;
}

export function receiptRequestedTimeLabel(order: AdminOrderRow): string {
  if (order.requested_time_type === "asap") return "ASAP";
  if (order.requested_for) {
    return new Date(order.requested_for).toLocaleString("de-DE", {
      timeZone: "Europe/Berlin",
      dateStyle: "short",
      timeStyle: "short",
    });
  }
  return "Scheduled";
}

export function receiptStatusLabel(status: AdminOrderRow["status"]): string {
  return adminStatusLabel(status);
}

export function orderItemUnitTotalCents(item: AdminOrderItem): number {
  return item.unit_price_cents;
}

export function orderItemLineTotalCents(item: AdminOrderItem): number {
  return item.unit_price_cents * item.quantity;
}

export function formatModifierLine(mod: AdminOrderItem["modifiers"][0]): string {
  const price =
    mod.price_cents_snapshot > 0
      ? ` (+${formatPriceCents(mod.price_cents_snapshot)})`
      : "";
  return `+ ${mod.option_name_snapshot}${price}`;
}

export function receiptDeliveryAddressBlock(order: AdminOrderRow): string | null {
  if (order.fulfillment_type !== "delivery") return null;
  return formatAdminDeliveryAddress(order);
}

export function receiptPlacedLabel(iso: string): string {
  return formatOrderPlacedBerlin(iso);
}