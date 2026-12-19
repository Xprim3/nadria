import { formatOrderPlacedBerlin } from "@/lib/admin/order-time";
import { formatPriceCents } from "@/lib/format";
import type { AdminOrderItem, AdminOrderRow } from "@/lib/ordering/admin-orders";
import { formatAdminDeliveryAddress } from "@/lib/ordering/format-admin-delivery";
import { adminStatusLabel } from "@/lib/ordering/status";
import type { FulfillmentType } from "@/lib/ordering/types";

export const A4_ORDER_RECEIPT_PRINT_ROOT_ID = "a4-order-receipt";

export const RECEIPT_RESTAURANT = {
  name: "Pizzeria Adria",
  addressLine: "Koblenzer Str. 1F",
  cityLine: "54293 Trier",
  phone: "+49 651 966 45 88",
} as const;

export const A4_RECEIPT_PRINT_CSS = `
@media print {
  @page { size: A4 portrait; margin: 12mm; }
  body * { visibility: hidden; }
  #${A4_ORDER_RECEIPT_PRINT_ROOT_ID},
  #${A4_ORDER_RECEIPT_PRINT_ROOT_ID} * { visibility: visible; }
  #${A4_ORDER_RECEIPT_PRINT_ROOT_ID} {
    position: absolute;
    left: 0;
    top: 0;
    width: 100%;
    max-width: 186mm;
    margin: 0;
    padding: 0;
    background: #fff;
    color: #000;
  }
}
`;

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

export function receiptPaymentLabel(paymentMethod: string): string {
  return paymentMethod === "cash" ? "Cash" : "Card";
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