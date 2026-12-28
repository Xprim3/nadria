import { NextResponse } from "next/server";
import { firstRow, requireSql } from "@/lib/db";
import { setOrderPaymentStatus } from "@/lib/ordering/update-order-payment";
import { checkPayPalCaptureRateLimit } from "@/lib/ordering/rate-limit";
import { applyCompletedPayPalCapture } from "@/lib/payments/paypal-capture-apply";
import {
  capturePayPalOrder,
  isTransientPayPalCaptureError,
} from "@/lib/payments/paypal";
import { clientIpFromRequest } from "@/lib/payments/client-ip";
import { verifySameOriginRequest } from "@/lib/security/same-origin";

type Body = {
  paypalOrderId?: string;
  publicToken?: string;
};

export async function POST(request: Request) {
  if (process.env.NEXT_PUBLIC_PAYPAL_ENABLED !== "true" || !process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID?.trim()) {
    return NextResponse.json({ error: "Online-Zahlung ist deaktiviert." }, { status: 503 });
  }
  if (!verifySameOriginRequest(request)) {
    return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 403 });
  }

  const ip = clientIpFromRequest(request);
  const rate = await checkPayPalCaptureRateLimit(ip);
  if (!rate.ok) {
    return NextResponse.json(
      { error: "Zu viele Anfragen. Bitte versuche es später erneut." },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSec) },
      },
    );
  }

  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 400 });
  }

  if (typeof body?.paypalOrderId !== "string" || typeof body.publicToken !== "string") {
    return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 400 });
  }
  const paypalOrderId = body.paypalOrderId.trim();
  const publicToken = body.publicToken.trim();
  if (!paypalOrderId || !publicToken) {
    return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 400 });
  }

  const sql = requireSql();
  const order = firstRow<{
    id: string;
    order_number: string;
    total_cents: number;
    payment_status: string;
    paypal_order_id: string | null;
  }>(
    await sql`
      select id, order_number, total_cents, payment_status, paypal_order_id
      from customer_order
      where payment_method = 'paypal' and paypal_order_id = ${paypalOrderId}
        and public_token = ${publicToken}
      limit 1
    `,
  );

  if (!order) {
    return NextResponse.json({ error: "Bestellung nicht gefunden." }, { status: 404 });
  }

  if (order.payment_status === "paid") {
    return NextResponse.json({ ok: true, publicToken });
  }

  if (!["pending", "failed"].includes(order.payment_status)) {
    return NextResponse.json({ error: "Zahlungsstatus geändert." }, { status: 409 });
  }

  try {
    const capture = await capturePayPalOrder(paypalOrderId);
    const outcome = await applyCompletedPayPalCapture(sql, order, capture, paypalOrderId);

    switch (outcome.kind) {
      case "already_paid":
        return NextResponse.json({ ok: true, publicToken });
      case "paid":
        return NextResponse.json({ ok: true, publicToken });
      case "amount_mismatch":
        return NextResponse.json(
          { error: "Zahlungsbetrag konnte nicht bestätigt werden." },
          { status: 402 },
        );
      case "not_completed":
        await setOrderPaymentStatus(sql, order.id, "failed");
        return NextResponse.json(
          { error: "Zahlung konnte nicht abgeschlossen werden." },
          { status: 402 },
        );
      case "schema_unavailable":
        return NextResponse.json(
          { error: "Zahlungsspeicher ist nicht verfügbar." },
          { status: 503 },
        );
      default: {
        const exhaustive: never = outcome;
        return exhaustive;
      }
    }
  } catch (err) {
    console.error(err);
    if (!isTransientPayPalCaptureError(err)) {
      await setOrderPaymentStatus(sql, order.id, "failed");
    }
    return NextResponse.json(
      { error: "Zahlung konnte nicht abgeschlossen werden." },
      { status: 502 },
    );
  }
}