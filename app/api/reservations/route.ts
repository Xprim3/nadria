import { NextResponse } from "next/server";
import { hasAdminSession } from "@/lib/auth/admin-session";
import { firstRow, requireSql } from "@/lib/db";
import { loadOrderingCatalogForRestaurant } from "@/lib/data/ordering-storefront";
import { checkOrderPostRateLimit } from "@/lib/ordering/rate-limit";
import {
  PUBLIC_RESERVATION_DISABLED_MESSAGE,
  isPublicOrderingGateOpen,
} from "@/lib/ordering/public-ordering-gate";
import { insertReservation } from "@/lib/reservations/create-reservation";
import { ReservationValidationError } from "@/lib/reservations/errors";
import { parseCreateReservationBody } from "@/lib/reservations/parse-reservation-body";
import { validateCreateReservationInput } from "@/lib/reservations/validate-reservation";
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
    body = parseCreateReservationBody(raw);
  } catch (err) {
    if (err instanceof ReservationValidationError) {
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

    const { settings, hours } = await loadOrderingCatalogForRestaurant(
      restaurant.id,
    );
    const isAdmin = await hasAdminSession();
    if (!isPublicOrderingGateOpen(settings.ordering_enabled, isAdmin)) {
      return NextResponse.json(
        { error: PUBLIC_RESERVATION_DISABLED_MESSAGE },
        { status: 503 },
      );
    }

    const now = new Date();
    const validated = validateCreateReservationInput({
      body,
      hours,
      slotIntervalMinutes: settings.slot_interval_minutes,
      now,
    });

    const created = await insertReservation(sql, {
      restaurantId: restaurant.id,
      ...validated,
      now,
    });

    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    if (err instanceof ReservationValidationError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: 400 });
    }
    console.error(err);
    return NextResponse.json(
      { error: "Reservierung fehlgeschlagen. Bitte versuche es erneut." },
      { status: 500 },
    );
  }
}