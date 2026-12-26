import type { FulfillmentType } from "@/lib/ordering/types";
import type { PaymentStatus } from "@/lib/ordering/payment-status";

export function adminPaymentBadgeLabel(input: {
  payment_method: string;
  payment_status?: PaymentStatus | string | null;
}): string {
  const method = input.payment_method;
  const status = input.payment_status ?? null;

  if (status === "refunded") return "Refunded";
  if (status === "partially_refunded") return "Partially refunded";

  if (method === "cash") return "Cash";
  if (method === "paypal") {
    if (status === "paid") return "Paid · PayPal/Card";
    if (status === "pending") return "PayPal · Pending";
    if (status === "failed") return "PayPal · Failed";
    return "PayPal";
  }
  if (method === "card") return "Card";
  return method;
}

export function customerPaymentStatusLabel(input: {
  payment_method: string;
  payment_status?: PaymentStatus | string | null;
  fulfillment: FulfillmentType;
}): string {
  const { payment_method: method, fulfillment } = input;
  const status = input.payment_status ?? "unpaid";

  if (status === "refunded") return "Erstattet";
  if (status === "partially_refunded") return "Teilerstattet";

  if (method === "paypal") {
    if (status === "paid") {
      return "Online bezahlt (PayPal / Kreditkarte)";
    }
    if (status === "pending") return "Zahlung ausstehend";
    if (status === "failed") return "Zahlung fehlgeschlagen";
    return "Online bezahlt (PayPal / Kreditkarte)";
  }

  if (method === "cash") {
    return fulfillment === "pickup"
      ? "Barzahlung bei Abholung"
      : "Barzahlung bei Lieferung";
  }

  if (method === "card") {
    return fulfillment === "pickup"
      ? "Kartenzahlung bei Abholung"
      : "Kartenzahlung bei Lieferung";
  }

  return fulfillment === "pickup"
    ? "Barzahlung bei Abholung"
    : "Barzahlung bei Lieferung";
}