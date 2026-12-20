import type { Sql } from "@/lib/db";
import { firstRow } from "@/lib/db";
import { applyRefundToOrder, markOrderPaidFromCapture, setOrderPaymentStatus } from "@/lib/ordering/update-order-payment";
import {
  parsePayPalAmountToCents,
  paymentStatusFromRefund,
  type PayPalWebhookEvent,
} from "@/lib/payments/paypal";

export type WebhookHandleResult =
  | { kind: "ignored" }
  | { kind: "processed"; orderId: string | null }
  | { kind: "duplicate" };

export async function handlePayPalWebhookEvent(
  sql: Sql,
  event: PayPalWebhookEvent,
): Promise<WebhookHandleResult> {
  switch (event.event_type) {
    case "PAYMENT.CAPTURE.COMPLETED":
      return handleCaptureCompleted(sql, event);
    case "PAYMENT.CAPTURE.DENIED":
      return handleCaptureDenied(sql, event);
    case "PAYMENT.CAPTURE.REFUNDED":
      return handleCaptureRefunded(sql, event);
    default:
      return { kind: "ignored" };
  }
}

async function findOrderForCaptureEvent(sql: Sql, event: PayPalWebhookEvent) {
  const resource = event.resource;
  const captureId = resource?.id;
  const customId = resource?.custom_id;

  if (customId) {
    const row = firstRow<{ id: string; total_cents: number; payment_status: string }>(
      await sql`
        select id, total_cents, payment_status
        from customer_order
        where id = ${customId}::uuid
        limit 1
      `,
    );
    if (row) return row;
  }

  if (captureId) {
    return firstRow<{ id: string; total_cents: number; payment_status: string }>(
      await sql`
        select id, total_cents, payment_status
        from customer_order
        where paypal_order_id = ${resource?.supplementary_data?.related_ids?.order_id ?? null}
           or paypal_capture_id = ${captureId}
        limit 1
      `,
    );
  }

  return undefined;
}

async function handleCaptureCompleted(
  sql: Sql,
  event: PayPalWebhookEvent,
): Promise<WebhookHandleResult> {
  const resource = event.resource;
  const captureId = resource?.id;
  const currency = resource?.amount?.currency_code;
  const value = resource?.amount?.value;
  if (!captureId || !currency || !value) return { kind: "ignored" };

  const order = await findOrderForCaptureEvent(sql, event);
  if (!order) return { kind: "processed", orderId: null };

  const amountCents = parsePayPalAmountToCents(value, currency);
  if (amountCents === null || amountCents !== Number(order.total_cents)) {
    return { kind: "ignored" };
  }

  if (order.payment_status === "paid") {
    return { kind: "processed", orderId: order.id };
  }

  await markOrderPaidFromCapture(sql, order.id, { paypalCaptureId: captureId });
  return { kind: "processed", orderId: order.id };
}

async function handleCaptureDenied(
  sql: Sql,
  event: PayPalWebhookEvent,
): Promise<WebhookHandleResult> {
  const order = await findOrderForCaptureEvent(sql, event);
  if (!order) return { kind: "processed", orderId: null };
  if (order.payment_status === "paid") return { kind: "processed", orderId: order.id };

  await setOrderPaymentStatus(sql, order.id, "failed");
  return { kind: "processed", orderId: order.id };
}

async function handleCaptureRefunded(
  sql: Sql,
  event: PayPalWebhookEvent,
): Promise<WebhookHandleResult> {
  const resource = event.resource;
  const currency = resource?.amount?.currency_code;
  const value = resource?.amount?.value;
  const order = await findOrderForCaptureEvent(sql, event);
  if (!order || !currency || !value) return { kind: "processed", orderId: order?.id ?? null };

  const refundCents = parsePayPalAmountToCents(value, currency);
  if (refundCents === null) return { kind: "ignored" };

  const totalCents = Number(order.total_cents);
  const row = firstRow<{ refunded_cents: number }>(
    await sql`
      select refunded_cents from customer_order where id = ${order.id} limit 1
    `,
  );
  const prior = row ? Number(row.refunded_cents) : 0;
  const refundedCents = prior + refundCents;
  const paymentStatus = paymentStatusFromRefund(totalCents, refundedCents);

  await applyRefundToOrder(sql, order.id, { refundedCents, paymentStatus });
  return { kind: "processed", orderId: order.id };
}