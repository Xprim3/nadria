import { formatOrderPlacedBerlin } from "@/lib/admin/order-time";
import { formatPriceCents } from "@/lib/format";
import type { AdminOrderItem, AdminOrderRow } from "@/lib/ordering/admin-orders";
import { formatAdminDeliveryAddress } from "@/lib/ordering/format-admin-delivery";
import { adminStatusLabel } from "@/lib/ordering/status";
import type { FulfillmentType } from "@/lib/ordering/types";

export const A4_ORDER_RECEIPT_PRINT_ROOT_ID = "a4-order-receipt";
export const ADMIN_PRINT_RECEIPT_HOST_ID = "admin-print-receipt-host";

export const RECEIPT_RESTAURANT = {
  name: "Pizzeria Adria",
  addressLine: "Koblenzer Str. 1F",
  cityLine: "54293 Trier",
  phone: "+49 651 966 45 88",
} as const;

export const A4_RECEIPT_PRINT_CSS = `
@media print {
  @page { size: A4 portrait; margin: 12mm; }

  html,
  body {
    background: #ffffff !important;
    color: #000000 !important;
    margin: 0 !important;
    padding: 0 !important;
    height: auto !important;
  }

  body * {
    visibility: hidden;
  }

  #${ADMIN_PRINT_RECEIPT_HOST_ID},
  #${ADMIN_PRINT_RECEIPT_HOST_ID} * {
    visibility: visible;
  }

  #${ADMIN_PRINT_RECEIPT_HOST_ID} {
    position: fixed !important;
    top: 0 !important;
    left: 0 !important;
    right: 0 !important;
    bottom: auto !important;
    width: 100% !important;
    height: auto !important;
    margin: 0 !important;
    padding: 0 !important;
    background: #ffffff !important;
    color: #000000 !important;
    border: none !important;
    box-shadow: none !important;
    z-index: 2147483647 !important;
    display: block !important;
    overflow: visible !important;
    align-items: stretch !important;
    justify-content: flex-start !important;
  }

  #${ADMIN_PRINT_RECEIPT_HOST_ID} .admin-print-receipt-screen-only {
    display: none !important;
    visibility: hidden !important;
  }

  #${A4_ORDER_RECEIPT_PRINT_ROOT_ID},
  #${A4_ORDER_RECEIPT_PRINT_ROOT_ID} * {
    visibility: visible;
  }

  #${A4_ORDER_RECEIPT_PRINT_ROOT_ID} {
    position: fixed !important;
    top: 0 !important;
    left: 0 !important;
    width: 100% !important;
    max-width: 186mm !important;
    margin: 0 !important;
    padding: 0 !important;
    background: #ffffff !important;
    color: #000000 !important;
    box-shadow: none !important;
    border: none !important;
    max-height: none !important;
    overflow: visible !important;
  }

  #${A4_ORDER_RECEIPT_PRINT_ROOT_ID} .receipt-fulfillment-banner {
    background: #ffffff !important;
    color: #000000 !important;
  }

  #${A4_ORDER_RECEIPT_PRINT_ROOT_ID} .receipt-order-notes,
  #${A4_ORDER_RECEIPT_PRINT_ROOT_ID} .receipt-order-notes * {
    background: #ffffff !important;
    color: #000000 !important;
    border-color: #000000 !important;
  }

  #${A4_ORDER_RECEIPT_PRINT_ROOT_ID} .receipt-order-notes {
    border-width: 2px !important;
    border-style: solid !important;
  }

  #${A4_ORDER_RECEIPT_PRINT_ROOT_ID} header {
    padding-bottom: 0.35rem !important;
  }

  #${A4_ORDER_RECEIPT_PRINT_ROOT_ID} .receipt-section {
    margin-top: 0.45rem !important;
    padding-bottom: 0.35rem !important;
  }

  #${A4_ORDER_RECEIPT_PRINT_ROOT_ID} .receipt-fulfillment-banner {
    margin-top: 0.35rem !important;
    padding: 0.35rem 0.5rem !important;
  }

  #${A4_ORDER_RECEIPT_PRINT_ROOT_ID} .receipt-items-table th,
  #${A4_ORDER_RECEIPT_PRINT_ROOT_ID} .receipt-items-table td {
    padding-top: 0.15rem !important;
    padding-bottom: 0.15rem !important;
  }

  #${A4_ORDER_RECEIPT_PRINT_ROOT_ID} .receipt-items-table {
    margin-top: 0.25rem !important;
    font-size: 0.72rem !important;
    line-height: 1.25 !important;
  }

  #${A4_ORDER_RECEIPT_PRINT_ROOT_ID} .receipt-totals {
    margin-top: 0.45rem !important;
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