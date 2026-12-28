import { firstRow, type Sql } from "@/lib/db";
import {
  markOrderFailedPreservingCaptureId,
  markOrderPaidFromCapture,
} from "@/lib/ordering/update-order-payment";
import { logPayPalCaptureAmountMismatch } from "@/lib/payments/paypal-capture-mismatch";
import { parsePayPalAmountToCents } from "@/lib/payments/paypal";

export type CompletedCaptureInput = {
  captureId: string;
  currencyCode: string;
  amountValue: string;
  status: string;
};

export type CaptureOrderContext = {
  id: string;
  order_number: string;
  total_cents: number;
  payment_status: string;
  paypal_order_id: string | null;
};

export type ApplyCompletedCaptureResult =
  | { kind: "paid" }
  | { kind: "amount_mismatch" }
  | { kind: "not_completed" }
  | { kind: "already_paid" }
  | { kind: "schema_unavailable" };

export async function applyCompletedPayPalCapture(
  sql: Sql,
  order: CaptureOrderContext,
  capture: CompletedCaptureInput,
  paypalOrderId?: string | null,
): Promise<ApplyCompletedCaptureResult> {
  if (order.payment_status === "paid") {
    return { kind: "already_paid" };
  }

  if (capture.status !== "COMPLETED") {
    return { kind: "not_completed" };
  }

  const expectedCents = Number(order.total_cents);
  const capturedCents = parsePayPalAmountToCents(capture.amountValue, capture.currencyCode);
  if (capturedCents === null || capturedCents !== expectedCents) {
    logPayPalCaptureAmountMismatch({
      orderId: order.id,
      orderNumber: order.order_number,
      paypalOrderId: paypalOrderId ?? order.paypal_order_id,
      paypalCaptureId: capture.captureId,
      expectedCents,
      capturedCents,
      capturedCurrency: capture.currencyCode,
    });
    const stored = await markOrderFailedPreservingCaptureId(sql, order.id, capture.captureId);
    return stored ? { kind: "amount_mismatch" } : { kind: "schema_unavailable" };
  }

  const updated = await markOrderPaidFromCapture(sql, order.id, {
    paypalCaptureId: capture.captureId,
  });
  if (updated) return { kind: "paid" };
  const latest = firstRow<{ payment_status: string }>(await sql`select payment_status from customer_order where id = ${order.id}`);
  return latest?.payment_status === "paid"
    ? { kind: "already_paid" }
    : { kind: "schema_unavailable" };
}