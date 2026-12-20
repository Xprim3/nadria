import { NextResponse } from "next/server";
import { firstRow, requireSql } from "@/lib/db";
import { markOrderPaidFromCapture, setOrderPaymentStatus } from "@/lib/ordering/update-order-payment";
import {
  capturePayPalOrder,
  verifyCaptureMatchesOrderTotal,
} from "@/lib/payments/paypal";
import { verifySameOriginRequest } from "@/lib/security/same-origin";

type Body = {
  paypalOrderId?: string;
  publicToken?: string;
};

export async function POST(request: Request) {
  if (!verifySameOriginRequest(request)) {
    return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 403 });
  }

  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 400 });
  }

  const paypalOrderId = body.paypalOrderId?.trim();
  const publicToken = body.publicToken?.trim();
  if (!paypalOrderId || !publicToken) {
    return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 400 });
  }

  const sql = requireSql();
  const order = firstRow<{
    id: string;
    total_cents: number;
    payment_status: string;
  }>(
    await sql`
      select id, total_cents, payment_status
      from customer_order
      where paypal_order_id = ${paypalOrderId}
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

  try {
    const capture = await capturePayPalOrder(paypalOrderId);
    if (capture.status !== "COMPLETED") {
      await setOrderPaymentStatus(sql, order.id, "failed");
      return NextResponse.json(
        { error: "Zahlung konnte nicht abgeschlossen werden." },
        { status: 402 },
      );
    }

    const matches = verifyCaptureMatchesOrderTotal({
      currencyCode: capture.currencyCode,
      amountValue: capture.amountValue,
      totalCents: Number(order.total_cents),
    });
    if (!matches) {
      await setOrderPaymentStatus(sql, order.id, "failed");
      return NextResponse.json(
        { error: "Zahlungsbetrag konnte nicht bestätigt werden." },
        { status: 402 },
      );
    }

    const updated = await markOrderPaidFromCapture(sql, order.id, {
      paypalCaptureId: capture.captureId,
    });
    if (!updated) {
      return NextResponse.json(
        { error: "Zahlungsspeicher ist nicht verfügbar." },
        { status: 503 },
      );
    }

    return NextResponse.json({ ok: true, publicToken });
  } catch (err) {
    console.error(err);
    await setOrderPaymentStatus(sql, order.id, "failed");
    return NextResponse.json(
      { error: "Zahlung konnte nicht abgeschlossen werden." },
      { status: 502 },
    );
  }
}