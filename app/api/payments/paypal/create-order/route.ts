import { NextResponse } from "next/server";
import { insertOrderAtomically } from "@/lib/ordering/create-order-transaction";
import { parsePlaceOrderBody } from "@/lib/ordering/parse-place-order-body";
import { OrderValidationError } from "@/lib/ordering/pricing";
import { prepareValidatedPlaceOrder } from "@/lib/ordering/place-order-shared";
import { checkOrderPostRateLimit } from "@/lib/ordering/rate-limit";
import {
  savePayPalOrderId,
  setOrderPaymentStatus,
} from "@/lib/ordering/update-order-payment";
import { createPayPalCheckoutOrder } from "@/lib/payments/paypal";
import { clientIpFromRequest } from "@/lib/payments/client-ip";
import { verifySameOriginRequest } from "@/lib/security/same-origin";

export async function POST(request: Request) {
  if (process.env.NEXT_PUBLIC_PAYPAL_ENABLED !== "true" || !process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID?.trim()) {
    return NextResponse.json({ error: "Online-Zahlung ist deaktiviert." }, { status: 503 });
  }
  if (!verifySameOriginRequest(request)) {
    return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 403 });
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 400 });
  }

  let body;
  try {
    body = parsePlaceOrderBody(raw, { allowOnlinePayment: true });
  } catch (err) {
    if (err instanceof OrderValidationError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: 400 });
    }
    return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 400 });
  }

  const ip = clientIpFromRequest(request);
  const rate = await checkOrderPostRateLimit(ip);
  if (!rate.ok) {
    return NextResponse.json(
      { error: "Zu viele Anfragen. Bitte versuche es später erneut." },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSec) },
      },
    );
  }

  const preparedResult = await prepareValidatedPlaceOrder({
    body,
    paymentMode: "online",
  });
  if (!preparedResult.ok) {
    return NextResponse.json(
      { error: preparedResult.error },
      { status: preparedResult.status },
    );
  }

  const { prepared } = preparedResult;
  const { validated, sql } = prepared;

  if (validated.breakdown.totalCents <= 0) {
    return NextResponse.json(
      { error: "Der Bestellbetrag ist ungültig." },
      { status: 400 },
    );
  }

  let orderNumber = "";
  let publicToken = "";
  let orderId = "";

  try {
    const inserted = await insertOrderAtomically(
      sql,
      {
        restaurantId: prepared.restaurantId,
        fulfillmentType: body.fulfillmentType,
        requestedTimeType: body.requestedTimeType,
        requestedFor: validated.requestedFor,
        customerName: validated.customerName,
        customerPhone: validated.normalizedPhone,
        customerEmail: body.customerEmail?.trim() || null,
        deliveryStreet: body.deliveryStreet?.trim() || null,
        deliveryHouseNumber: body.deliveryHouseNumber?.trim() || null,
        deliveryPostalCode: body.deliveryPostalCode?.trim() || null,
        deliveryCity: body.deliveryCity?.trim() || null,
        deliveryFloorNotes: body.deliveryFloorNotes?.trim() || null,
        deliveryZoneId: body.deliveryZoneId || null,
        paymentDb: validated.paymentDb,
        paymentStatus: "pending",
        subtotalCents: validated.breakdown.subtotalCents,
        deliveryFeeCents: validated.breakdown.deliveryFeeCents,
        totalCents: validated.breakdown.totalCents,
        customerNotes: body.customerNotes?.trim() || null,
        lines: validated.breakdown.lines,
      },
      prepared.now,
    );
    orderNumber = inserted.orderNumber;
    publicToken = inserted.publicToken;
    orderId = inserted.orderId;
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      {
        error:
          "Online-Zahlung ist derzeit nicht verfügbar. Bitte wähle Barzahlung oder versuche es später.",
      },
      { status: 503 },
    );
  }

  try {
    const paypalOrder = await createPayPalCheckoutOrder({
      totalCents: validated.breakdown.totalCents,
      orderId,
      orderNumber,
    });

    const saved = await savePayPalOrderId(sql, orderId, paypalOrder.id);
    if (!saved) {
      await setOrderPaymentStatus(sql, orderId, "failed");
      return NextResponse.json(
        {
          error:
            "Online-Zahlung ist derzeit nicht verfügbar. Bitte wähle Barzahlung.",
        },
        { status: 503 },
      );
    }

    return NextResponse.json({
      paypalOrderId: paypalOrder.id,
      publicToken,
      orderNumber,
    });
  } catch (err) {
    console.error(err);
    await setOrderPaymentStatus(sql, orderId, "failed");
    return NextResponse.json(
      {
        error:
          "PayPal konnte die Zahlung nicht starten. Bitte versuche es erneut oder wähle Barzahlung.",
      },
      { status: 502 },
    );
  }
}