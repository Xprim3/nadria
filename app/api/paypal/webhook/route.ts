import { NextResponse } from "next/server";
import { firstRow, requireSql } from "@/lib/db";
import { isPostgresUniqueViolation } from "@/lib/ordering/postgres-errors";
import {
  handlePayPalWebhookEvent,
  type WebhookHandleResult,
} from "@/lib/payments/paypal-webhook";
import {
  readPayPalWebhookHeaders,
  verifyPayPalWebhookSignature,
  type PayPalWebhookEvent,
} from "@/lib/payments/paypal";

export async function POST(request: Request) {
  const rawBody = await request.text();
  const headers = readPayPalWebhookHeaders(request);
  if (!headers) {
    return NextResponse.json({ error: "Missing PayPal headers." }, { status: 400 });
  }

  let verified = false;
  try {
    verified = await verifyPayPalWebhookSignature(headers, rawBody);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Verification failed." }, { status: 401 });
  }

  if (!verified) {
    return NextResponse.json({ error: "Invalid signature." }, { status: 401 });
  }

  let event: PayPalWebhookEvent;
  try {
    event = JSON.parse(rawBody) as PayPalWebhookEvent;
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  if (!event.id || !event.event_type) {
    return NextResponse.json({ error: "Invalid event." }, { status: 400 });
  }

  const sql = requireSql();

  try {
    await sql`
      insert into payment_event (
        provider, event_id, event_type, payload
      ) values (
        'paypal', ${event.id}, ${event.event_type}, ${JSON.stringify(event)}::jsonb
      )
    `;
  } catch (err) {
    if (isPostgresUniqueViolation(err)) {
      return NextResponse.json({ ok: true, duplicate: true });
    }
    throw err;
  }

  const inserted = firstRow<{ id: string }>(
    await sql`
      select id from payment_event where event_id = ${event.id} limit 1
    `,
  );

  let result: WebhookHandleResult = { kind: "ignored" };
  try {
    result = await handlePayPalWebhookEvent(sql, event);
  } catch (err) {
    console.error(err);
  }

  if (inserted && result.kind === "processed" && result.orderId) {
    await sql`
      update payment_event
      set order_id = ${result.orderId}
      where event_id = ${event.id}
    `;
  }

  return NextResponse.json({ ok: true });
}