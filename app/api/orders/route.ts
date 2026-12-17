import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { loadOrderingCatalogForRestaurant } from "@/lib/data/ordering-storefront";
import { firstRow, requireSql } from "@/lib/db";
import { formatDailyOrderNumber } from "@/lib/ordering/order-number";
import { checkRateLimit } from "@/lib/ordering/rate-limit";
import { OrderValidationError } from "@/lib/ordering/pricing";
import type { PlaceOrderInput } from "@/lib/ordering/types";
import { validatePlaceOrderInput } from "@/lib/ordering/validate-order";

function clientIp(request: Request) {
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]?.trim() ?? "unknown";
  return "unknown";
}

export async function POST(request: Request) {
  let body: PlaceOrderInput;
  try {
    body = (await request.json()) as PlaceOrderInput;
  } catch {
    return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 400 });
  }

  const ip = clientIp(request);
  const phoneKey = body.customerPhone?.replace(/\D/g, "").slice(0, 24) ?? "";
  const rate = checkRateLimit(`${ip}:${phoneKey}`);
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

    const now = new Date();
    const validated = validatePlaceOrderInput({
      body,
      settings,
      hours,
      catalog,
      deliveryZones,
      now,
    });

    const publicToken = randomBytes(24).toString("hex");
    const prefix = formatDailyOrderNumber(0, now).slice(0, -3);

    const recent = firstRow<{ order_number: string }>(
      await sql`
        select order_number
        from customer_order
        where restaurant_id = ${restaurant.id}
          and order_number like ${`${prefix}%`}
        order by created_at desc
        limit 1
      `,
    );
    let seq = 1;
    if (recent?.order_number) {
      const part = recent.order_number.split("-").pop();
      const parsed = Number(part);
      if (Number.isFinite(parsed)) seq = parsed + 1;
    }
    const orderNumber = formatDailyOrderNumber(seq, now);

    const orderRow = firstRow<{ id: string }>(
      await sql`
        insert into customer_order (
          restaurant_id, order_number, public_token, status,
          fulfillment_type, requested_time_type, requested_for,
          customer_name, customer_phone, customer_email,
          delivery_street, delivery_house_number, delivery_postal_code,
          delivery_city, delivery_floor_notes, delivery_zone_id,
          payment_method, subtotal_cents, delivery_fee_cents, total_cents,
          customer_notes
        ) values (
          ${restaurant.id}, ${orderNumber}, ${publicToken}, 'pending',
          ${body.fulfillmentType}, ${body.requestedTimeType},
          ${validated.requestedFor},
          ${validated.customerName}, ${validated.normalizedPhone},
          ${body.customerEmail?.trim() || null},
          ${body.deliveryStreet?.trim() || null},
          ${body.deliveryHouseNumber?.trim() || null},
          ${body.deliveryPostalCode?.trim() || null},
          ${body.deliveryCity?.trim() || null},
          ${body.deliveryFloorNotes?.trim() || null},
          ${body.deliveryZoneId || null},
          ${validated.paymentDb},
          ${validated.breakdown.subtotalCents},
          ${validated.breakdown.deliveryFeeCents},
          ${validated.breakdown.totalCents},
          ${body.customerNotes?.trim() || null}
        )
        returning id
      `,
    );
    if (!orderRow) throw new Error("Order insert failed.");

    try {
      for (const line of validated.breakdown.lines) {
        const itemRow = firstRow<{ id: string }>(
          await sql`
            insert into order_item (
              order_id, menu_item_id, item_number_snapshot, name_snapshot,
              unit_price_cents, vat_rate_snapshot, quantity, item_notes
            ) values (
              ${orderRow.id}, ${line.menuItemId}, ${line.itemNumber},
              ${line.name}, ${line.unitTotalCents}, ${line.vatRate},
              ${line.quantity}, ${line.note}
            )
            returning id
          `,
        );
        if (!itemRow) continue;
        for (const mod of line.modifiers) {
          await sql`
            insert into order_item_modifier (
              order_item_id, group_name_snapshot, option_name_snapshot,
              price_cents_snapshot
            ) values (
              ${itemRow.id}, ${mod.groupName}, ${mod.optionName},
              ${mod.priceCents}
            )
          `;
        }
      }
    } catch (itemErr) {
      await sql`delete from customer_order where id = ${orderRow.id}`;
      throw itemErr;
    }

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