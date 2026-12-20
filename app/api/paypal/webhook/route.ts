import { NextResponse } from "next/server";
import { requireSql } from "@/lib/db";
import { processPayPalWebhookInTransaction } from "@/lib/payments/paypal-webhook-transaction";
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
  const outcome = await processPayPalWebhookInTransaction(sql, event);

  if (!outcome.ok) {
    return NextResponse.json(
      { error: "Webhook processing failed." },
      { status: outcome.status },
    );
  }

  if (outcome.duplicate) {
    return NextResponse.json({ ok: true, duplicate: true });
  }

  return NextResponse.json({ ok: true });
}