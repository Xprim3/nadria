import { NextResponse } from "next/server";
import { firstRow, getSql, rowsAsArray } from "@/lib/db";
import { isPostgresUndefinedColumn } from "@/lib/public/google-reviews";
import { customerStatusLabel } from "@/lib/ordering/status";
import { isOrderTrackingExpired } from "@/lib/ordering/tracking-expiry";
import { mapPaymentMethodDbToDisplay } from "@/lib/ordering/validate-order";
import type { FulfillmentType, OrderStatus } from "@/lib/ordering/types";

type Params = { params: Promise<{ token: string }> };

type OrderRow = {
  order_number: string;
  status: string;
  fulfillment_type: string;
  requested_time_type: string;
  requested_for: string | null;
  customer_name: string;
  customer_phone: string;
  payment_method: string;
  payment_status: string | null;
  subtotal_cents: number;
  delivery_fee_cents: number;
  total_cents: number;
  estimated_minutes: number | null;
  rejection_reason: string | null;
  customer_notes: string | null;
  delivery_street: string | null;
  delivery_house_number: string | null;
  delivery_postal_code: string | null;
  delivery_city: string | null;
  delivery_floor_notes: string | null;
  created_at: string;
  restaurant_phone: string | null;
};

async function loadOrderByToken(sql: NonNullable<ReturnType<typeof getSql>>, token: string) {
  try {
    return firstRow<OrderRow>(
      await sql`
        select
          o.order_number, o.status, o.fulfillment_type, o.requested_time_type,
          o.requested_for, o.customer_name, o.customer_phone, o.payment_method, o.payment_status,
          o.subtotal_cents, o.delivery_fee_cents, o.total_cents,
          o.estimated_minutes, o.rejection_reason, o.customer_notes,
          o.delivery_street, o.delivery_house_number, o.delivery_postal_code,
          o.delivery_city, o.delivery_floor_notes,
          o.created_at,
          r.phone as restaurant_phone
        from customer_order o
        join restaurant r on r.id = o.restaurant_id
        where o.public_token = ${token}
        limit 1
      `,
    );
  } catch (err) {
    if (!isPostgresUndefinedColumn(err)) throw err;
    const legacy = firstRow<Omit<OrderRow, "payment_status">>(
      await sql`
        select
          o.order_number, o.status, o.fulfillment_type, o.requested_time_type,
          o.requested_for, o.customer_name, o.customer_phone, o.payment_method,
          o.subtotal_cents, o.delivery_fee_cents, o.total_cents,
          o.estimated_minutes, o.rejection_reason, o.customer_notes,
          o.delivery_street, o.delivery_house_number, o.delivery_postal_code,
          o.delivery_city, o.delivery_floor_notes,
          o.created_at,
          r.phone as restaurant_phone
        from customer_order o
        join restaurant r on r.id = o.restaurant_id
        where o.public_token = ${token}
        limit 1
      `,
    );
    if (!legacy) return undefined;
    return { ...legacy, payment_status: null };
  }
}

export async function GET(_request: Request, { params }: Params) {
  const { token } = await params;
  if (!token || token.length < 16) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const sql = getSql();
  if (!sql) {
    return NextResponse.json({ error: "Unavailable." }, { status: 503 });
  }

  const order = await loadOrderByToken(sql, token);

  if (!order) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  if (isOrderTrackingExpired(order.created_at)) {
    return NextResponse.json(
      {
        expired: true,
        orderNumber: order.order_number,
        restaurantPhone: order.restaurant_phone,
      },
      { status: 410 },
    );
  }

  const items = rowsAsArray<{
    id: string;
    name_snapshot: string;
    item_number_snapshot: string | null;
    unit_price_cents: number;
    quantity: number;
    item_notes: string | null;
  }>(
    await sql`
      select id, name_snapshot, item_number_snapshot, unit_price_cents, quantity, item_notes
      from order_item
      where order_id = (
        select id from customer_order where public_token = ${token} limit 1
      )
    `,
  );

  const itemIds = items.map((i) => i.id);
  const modifiers =
    itemIds.length > 0
      ? rowsAsArray<{
          order_item_id: string;
          group_name_snapshot: string;
          option_name_snapshot: string;
          price_cents_snapshot: number;
        }>(
          await sql`
            select order_item_id, group_name_snapshot, option_name_snapshot, price_cents_snapshot
            from order_item_modifier
            where order_item_id = any(${itemIds}::uuid[])
          `,
        )
      : [];

  const modsByItem = new Map<string, typeof modifiers>();
  for (const m of modifiers) {
    const list = modsByItem.get(m.order_item_id) ?? [];
    list.push(m);
    modsByItem.set(m.order_item_id, list);
  }

  const fulfillment = order.fulfillment_type as FulfillmentType;
  const status = order.status as OrderStatus;

  return NextResponse.json({
    orderNumber: order.order_number,
    status,
    statusLabel: customerStatusLabel(status, fulfillment),
    fulfillmentType: fulfillment,
    requestedTimeType: order.requested_time_type,
    requestedFor: order.requested_for,
    estimatedMinutes: order.estimated_minutes,
    rejectionReason: order.rejection_reason,
    customerNotes: order.customer_notes,
    customerName: order.customer_name,
    customerPhone: order.customer_phone,
    paymentMethod: order.payment_method,
    paymentStatus: order.payment_status,
    deliveryStreet: order.delivery_street,
    deliveryHouseNumber: order.delivery_house_number,
    deliveryPostalCode: order.delivery_postal_code,
    deliveryCity: order.delivery_city,
    deliveryFloorNotes: order.delivery_floor_notes,
    paymentLabel: mapPaymentMethodDbToDisplay(
      order.payment_method,
      fulfillment,
      order.payment_status,
    ),
    subtotalCents: Number(order.subtotal_cents),
    deliveryFeeCents: Number(order.delivery_fee_cents),
    totalCents: Number(order.total_cents),
    restaurantPhone: order.restaurant_phone,
    createdAt: order.created_at,
    items: items.map((item) => ({
      name: item.name_snapshot,
      itemNumber: item.item_number_snapshot,
      unitPriceCents: Number(item.unit_price_cents),
      quantity: item.quantity,
      note: item.item_notes,
      modifiers: (modsByItem.get(item.id) ?? []).map((m) => ({
        group: m.group_name_snapshot,
        option: m.option_name_snapshot,
        priceCents: Number(m.price_cents_snapshot),
      })),
    })),
  });
}