import { NextResponse } from "next/server";
import { hasAdminSession } from "@/lib/auth/admin-session";
import { loadOrderingCatalogForRestaurant } from "@/lib/data/ordering-storefront";
import { firstRow, requireSql } from "@/lib/db";
import { insertOrderAtomically } from "@/lib/ordering/create-order-transaction";
import { parsePlaceOrderBody } from "@/lib/ordering/parse-place-order-body";
import { OrderValidationError } from "@/lib/ordering/pricing";
import {
  PUBLIC_ORDERING_DISABLED_MESSAGE,
  isPublicOrderingGateOpen,
} from "@/lib/ordering/public-ordering-gate";
import { checkOrderPostRateLimit } from "@/lib/ordering/rate-limit";
import { validatePlaceOrderInput } from "@/lib/ordering/validate-order";
import { verifySameOriginRequest } from "@/lib/security/same-origin";

function clientIp(request: Request) {
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]?.trim() ?? "unknown";
  return "unknown";
}

export async function POST(request: Request) {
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
    body = parsePlaceOrderBody(raw);
  } catch (err) {
    if (err instanceof OrderValidationError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: 400 });
    }
    return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 400 });
  }

  const ip = clientIp(request);
  const phoneKey = body.customerPhone.replace(/\D/g, "").slice(0, 24);
  const rate = checkOrderPostRateLimit(ip, phoneKey);
  if (!rate.ok) {
    return NextResponse.json(
      { error: "Zu viele Anfragen. Bitte versuche es später erneut." },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSec) },
      },
    );
  }

  try {
    const sql = requireSql();
    const restaurant = firstRow<{ id: string }>(
      await sql`select id from restaurant limit 1`,
    );
    if (!restaurant) {
      return NextResponse.json({ error: "Restaurant nicht gefunden." }, { status: 503 });
    }

    const { catalog, deliveryZones, settings, hours } =
      await loadOrderingCatalogForRestaurant(restaurant.id);

    const isAdmin = await hasAdminSession();
    if (!isPublicOrderingGateOpen(settings.ordering_enabled, isAdmin)) {
      return NextResponse.json(
        { error: PUBLIC_ORDERING_DISABLED_MESSAGE },
        { status: 503 },
      );
    }

    const settingsForValidation =
      isAdmin && !settings.ordering_enabled
        ? { ...settings, ordering_enabled: true }
        : settings;

    const now = new Date();
    const validated = validatePlaceOrderInput({
      body,
      settings: settingsForValidation,
      hours,
      catalog,
      deliveryZones,
      now,
    });

    const { orderNumber, publicToken } = await insertOrderAtomically(
      sql,
      {
        restaurantId: restaurant.id,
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
        subtotalCents: validated.breakdown.subtotalCents,
        deliveryFeeCents: validated.breakdown.deliveryFeeCents,
        totalCents: validated.breakdown.totalCents,
        customerNotes: body.customerNotes?.trim() || null,
        lines: validated.breakdown.lines,
      },
      now,
    );

    return NextResponse.json({
      orderNumber,
      publicToken,
      redirectUrl: `/bestellung/${publicToken}`,
    });
  } catch (err) {
    if (err instanceof OrderValidationError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: 400 });
    }
    console.error(err);
    return NextResponse.json(
      { error: "Bestellung konnte nicht aufgegeben werden." },
      { status: 500 },
    );
  }
}