import type { NeonQueryFunctionInTransaction } from "@neondatabase/serverless";
import type { Sql } from "@/lib/db";
import { firstRow, rowsAsArray } from "@/lib/db";
import { logPayPalCaptureAmountMismatch } from "@/lib/payments/paypal-capture-mismatch";
import {
  parsePayPalAmountToCents,
  type PayPalWebhookEvent,
} from "@/lib/payments/paypal";
import { isValidUuid } from "@/lib/validate-uuid";

const TERMINAL_PAYMENT_STATUSES = new Set([
  "paid",
  "refunded",
  "partially_refunded",
]);

export function captureCompletedMayUpdatePaymentStatus(
  paymentStatus: string | null | undefined,
): boolean {
  return !TERMINAL_PAYMENT_STATUSES.has(paymentStatus ?? "");
}

export type WebhookOrderLookup =
  | { kind: "order_uuid"; orderId: string }
  | { kind: "paypal_order_id"; paypalOrderId: string }
  | { kind: "capture_id"; captureId: string }
  | { kind: "none" };

export function resolveWebhookOrderLookup(
  event: PayPalWebhookEvent,
): WebhookOrderLookup {
  const resource = event.resource;
  const customId = resource?.custom_id?.trim();
  if (customId && isValidUuid(customId)) {
    return { kind: "order_uuid", orderId: customId };
  }
  const paypalOrderId =
    resource?.supplementary_data?.related_ids?.order_id?.trim() ?? "";
  if (paypalOrderId) {
    return { kind: "paypal_order_id", paypalOrderId };
  }
  const captureId = resource?.supplementary_data?.related_ids?.capture_id?.trim();
  if (captureId) return { kind: "capture_id", captureId };
  return { kind: "none" };
}

type NeonTxn = NeonQueryFunctionInTransaction<boolean, boolean>;

type WebhookTxnRow = {
  inserted_count: number;
  order_id: string | null;
  order_number: string | null;
  paypal_order_id: string | null;
  total_cents: number | null;
  payment_status: string | null;
  paypal_capture_id: string | null;
};

export type ProcessPayPalWebhookResult =
  | { ok: true; duplicate?: boolean }
  | { ok: false; status: number };

export function canApplyCaptureDeniedToStatus(
  paymentStatus: string | null | undefined,
): boolean {
  return captureCompletedMayUpdatePaymentStatus(paymentStatus);
}

function buildCaptureCompletedQuery(
  txn: NeonTxn,
  event: PayPalWebhookEvent,
  payload: string,
) {
  const resource = event.resource;
  const captureId = resource?.id ?? "";
  const currency = resource?.amount?.currency_code ?? "";
  const value = resource?.amount?.value ?? "";
  const capturedCents = parsePayPalAmountToCents(value, currency);
  const lookup = resolveWebhookOrderLookup(event);

  if (!captureId || capturedCents === null || lookup.kind === "none") {
    throw new Error("Cannot reconcile PayPal event");
  }

  const orderWhere =
    lookup.kind === "order_uuid"
      ? txn`co.id = ${lookup.orderId}::uuid`
      : lookup.kind === "capture_id"
        ? txn`co.paypal_capture_id = ${lookup.captureId}`
        : txn`co.paypal_order_id = ${lookup.paypalOrderId}`;

  return txn`
    with ins as (
      insert into payment_event (
        provider, event_id, event_type, payload, order_id
      )
      select 'paypal', ${event.id}, ${event.event_type}, ${payload}::jsonb, co.id
      from customer_order co
      where ${orderWhere} and co.payment_method = 'paypal'
      on conflict (event_id) do nothing
      returning order_id
    ),
    order_touch as (
      update customer_order co
      set
        payment_status = case
          when co.total_cents = ${capturedCents} and ${currency} = 'EUR' then 'paid'
          else 'failed'
        end,
        paypal_capture_id = ${captureId},
        paid_at = case
          when co.total_cents = ${capturedCents} and ${currency} = 'EUR' then now()
          else co.paid_at
        end,
        updated_at = now()
      where co.id = (select order_id from ins)
        and co.payment_status not in ('paid', 'refunded', 'partially_refunded')
      returning
        co.id,
        co.order_number,
        co.paypal_order_id,
        co.total_cents,
        co.payment_status,
        co.paypal_capture_id
    )
    select
      (select count(*)::int from ins) as inserted_count,
      order_touch.id as order_id,
      order_touch.order_number,
      order_touch.paypal_order_id,
      order_touch.total_cents,
      order_touch.payment_status,
      order_touch.paypal_capture_id
    from order_touch
    union all
    select
      (select count(*)::int from ins) as inserted_count,
      null::uuid as order_id,
      null::text as order_number,
      null::text as paypal_order_id,
      null::int as total_cents,
      null::text as payment_status,
      null::text as paypal_capture_id
    from ins
    where not exists (select 1 from order_touch)
  `;
}

function buildCaptureDeniedQuery(
  txn: NeonTxn,
  event: PayPalWebhookEvent,
  payload: string,
) {
  const lookup = resolveWebhookOrderLookup(event);
  if (lookup.kind === "none") throw new Error("Cannot reconcile PayPal event");

  const orderWhere =
    lookup.kind === "order_uuid"
      ? txn`co.id = ${lookup.orderId}::uuid`
      : lookup.kind === "capture_id"
        ? txn`co.paypal_capture_id = ${lookup.captureId}`
        : txn`co.paypal_order_id = ${lookup.paypalOrderId}`;

  return txn`
    with ins as (
      insert into payment_event (
        provider, event_id, event_type, payload, order_id
      )
      select 'paypal', ${event.id}, ${event.event_type}, ${payload}::jsonb, co.id
      from customer_order co
      where ${orderWhere} and co.payment_method = 'paypal'
      on conflict (event_id) do nothing
      returning order_id
    ),
    order_touch as (
      update customer_order co
      set payment_status = 'failed', updated_at = now()
      where co.id = (select order_id from ins)
        and co.payment_status not in ('paid', 'refunded', 'partially_refunded')
      returning co.id, co.order_number, co.paypal_order_id, co.total_cents, co.payment_status, co.paypal_capture_id
    )
    select
      (select count(*)::int from ins) as inserted_count,
      order_touch.id as order_id,
      order_touch.order_number,
      order_touch.paypal_order_id,
      order_touch.total_cents,
      order_touch.payment_status,
      order_touch.paypal_capture_id
    from order_touch
    union all
    select
      (select count(*)::int from ins),
      null::uuid, null::text, null::text, null::int, null::text, null::text
    from ins
    where not exists (select 1 from order_touch)
  `;
}

function buildCaptureRefundedQuery(
  txn: NeonTxn,
  event: PayPalWebhookEvent,
  payload: string,
) {
  const resource = event.resource;
  const currency = resource?.amount?.currency_code ?? "";
  const value = resource?.amount?.value ?? "";
  const refundCents = parsePayPalAmountToCents(value, currency);
  const lookup = resolveWebhookOrderLookup(event);
  if (lookup.kind === "none" || refundCents === null) {
    throw new Error("Cannot reconcile PayPal event");
  }

  const orderWhere =
    lookup.kind === "order_uuid"
      ? txn`co.id = ${lookup.orderId}::uuid`
      : lookup.kind === "capture_id"
        ? txn`co.paypal_capture_id = ${lookup.captureId}`
        : txn`co.paypal_order_id = ${lookup.paypalOrderId}`;

  return txn`
    with ins as (
      insert into payment_event (
        provider, event_id, event_type, payload, order_id
      )
      select 'paypal', ${event.id}, ${event.event_type}, ${payload}::jsonb, co.id
      from customer_order co
      where ${orderWhere} and co.payment_method = 'paypal'
      on conflict (event_id) do nothing
      returning order_id
    ),
    order_touch as (
      update customer_order co
      set
        refunded_cents = co.refunded_cents + ${refundCents},
        payment_status = case
          when co.refunded_cents + ${refundCents} >= co.total_cents then 'refunded'
          else 'partially_refunded'
        end,
        updated_at = now()
      where co.id = (select order_id from ins)
      returning co.id, co.order_number, co.paypal_order_id, co.total_cents, co.payment_status, co.paypal_capture_id
    )
    select
      (select count(*)::int from ins) as inserted_count,
      order_touch.id as order_id,
      order_touch.order_number,
      order_touch.paypal_order_id,
      order_touch.total_cents,
      order_touch.payment_status,
      order_touch.paypal_capture_id
    from order_touch
    union all
    select
      (select count(*)::int from ins),
      null::uuid, null::text, null::text, null::int, null::text, null::text
    from ins
    where not exists (select 1 from order_touch)
  `;
}

function buildInsertOnlyQuery(txn: NeonTxn, event: PayPalWebhookEvent, payload: string) {
  return txn`
    with ins as (
      insert into payment_event (
        provider, event_id, event_type, payload
      ) values (
        'paypal', ${event.id}, ${event.event_type}, ${payload}::jsonb
      )
      on conflict (event_id) do nothing
      returning id
    )
    select
      (select count(*)::int from ins) as inserted_count,
      null::uuid as order_id,
      null::text as order_number,
      null::text as paypal_order_id,
      null::int as total_cents,
      null::text as payment_status,
      null::text as paypal_capture_id
  `;
}

function buildWebhookTransactionQuery(
  txn: NeonTxn,
  event: PayPalWebhookEvent,
  payload: string,
) {
  switch (event.event_type) {
    case "PAYMENT.CAPTURE.COMPLETED":
      return buildCaptureCompletedQuery(txn, event, payload);
    case "PAYMENT.CAPTURE.DENIED":
      return buildCaptureDeniedQuery(txn, event, payload);
    case "PAYMENT.CAPTURE.REFUNDED":
      return buildCaptureRefundedQuery(txn, event, payload);
    default:
      return buildInsertOnlyQuery(txn, event, payload);
  }
}

function auditCaptureCompletedMismatch(
  event: PayPalWebhookEvent,
  row: WebhookTxnRow,
): void {
  if (!row.order_id || row.payment_status !== "failed") return;

  const resource = event.resource;
  const currency = resource?.amount?.currency_code ?? "";
  const value = resource?.amount?.value ?? "";
  const captureId = resource?.id ?? row.paypal_capture_id ?? "";
  const capturedCents = parsePayPalAmountToCents(value, currency);

  logPayPalCaptureAmountMismatch({
    orderId: row.order_id,
    orderNumber: row.order_number,
    paypalOrderId: row.paypal_order_id,
    paypalCaptureId: captureId,
    expectedCents: Number(row.total_cents ?? 0),
    capturedCents,
    capturedCurrency: currency,
  });
}

async function paymentEventExists(sql: Sql, eventId: string): Promise<boolean> {
  const row = firstRow<{ id: string }>(
    await sql`select id from payment_event where event_id = ${eventId} limit 1`,
  );
  return Boolean(row?.id);
}

export async function processPayPalWebhookInTransaction(
  sql: Sql,
  event: PayPalWebhookEvent,
): Promise<ProcessPayPalWebhookResult> {
  const payload = JSON.stringify(event);

  try {
    const [txnResult] = await sql.transaction((txn) => [
      buildWebhookTransactionQuery(txn, event, payload),
    ]);

    const rows = rowsAsArray<WebhookTxnRow>(txnResult);
    const row = rows[0];
    const insertedCount = row?.inserted_count ?? 0;

    if (insertedCount === 0) {
      if (await paymentEventExists(sql, event.id)) {
        return { ok: true, duplicate: true };
      }
      return { ok: false, status: 500 };
    }

    if (event.event_type === "PAYMENT.CAPTURE.COMPLETED" && row?.order_id) {
      auditCaptureCompletedMismatch(event, row);
    }

    return { ok: true };
  } catch (err) {
    console.error(err);
    return { ok: false, status: 500 };
  }
}