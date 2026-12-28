import type { Sql } from "@/lib/db";
import { isPostgresUndefinedColumn } from "@/lib/public/google-reviews";
import type { PaymentStatus } from "@/lib/ordering/payment-status";

export async function markOrderFailedPreservingCaptureId(
  sql: Sql,
  orderId: string,
  paypalCaptureId: string,
): Promise<boolean> {
  try {
    const rows = await sql`
      update customer_order
      set
        payment_status = 'failed',
        paypal_capture_id = ${paypalCaptureId},
        updated_at = now()
      where id = ${orderId} and payment_method = 'paypal'
        and payment_status in ('pending', 'failed')
      returning id
    `;
    return Array.isArray(rows) && rows.length > 0;
  } catch (err) {
    if (isPostgresUndefinedColumn(err)) return false;
    throw err;
  }
}

export async function setOrderPaymentStatus(
  sql: Sql,
  orderId: string,
  paymentStatus: PaymentStatus,
): Promise<boolean> {
  try {
    const rows = await sql`
      update customer_order
      set payment_status = ${paymentStatus}, updated_at = now()
      where id = ${orderId} and payment_method = 'paypal'
        and payment_status in ('pending', 'failed')
      returning id
    `;
    return Array.isArray(rows) && rows.length > 0;
  } catch (err) {
    if (isPostgresUndefinedColumn(err)) return false;
    throw err;
  }
}

export async function markOrderPaidFromCapture(
  sql: Sql,
  orderId: string,
  input: { paypalCaptureId: string; paidAt?: Date },
): Promise<boolean> {
  const paidAt = input.paidAt ?? new Date();
  try {
    const rows = await sql`
      update customer_order
      set
        payment_status = 'paid',
        paypal_capture_id = ${input.paypalCaptureId},
        paid_at = ${paidAt},
        updated_at = now()
      where id = ${orderId} and payment_method = 'paypal'
        and payment_status in ('pending', 'failed')
      returning id
    `;
    return Array.isArray(rows) && rows.length > 0;
  } catch (err) {
    if (isPostgresUndefinedColumn(err)) return false;
    throw err;
  }
}

export async function savePayPalOrderId(
  sql: Sql,
  orderId: string,
  paypalOrderId: string,
): Promise<boolean> {
  try {
    await sql`
      update customer_order
      set paypal_order_id = ${paypalOrderId}, updated_at = now()
      where id = ${orderId}
    `;
    return true;
  } catch (err) {
    if (isPostgresUndefinedColumn(err)) return false;
    throw err;
  }
}

export async function applyRefundToOrder(
  sql: Sql,
  orderId: string,
  input: {
    refundedCents: number;
    paymentStatus: PaymentStatus;
  },
): Promise<boolean> {
  try {
    await sql`
      update customer_order
      set
        refunded_cents = ${input.refundedCents},
        payment_status = ${input.paymentStatus},
        updated_at = now()
      where id = ${orderId}
    `;
    return true;
  } catch (err) {
    if (isPostgresUndefinedColumn(err)) return false;
    throw err;
  }
}