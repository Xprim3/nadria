import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth/admin-api";
import { firstRow, requireSql, rowsAsArray } from "@/lib/db";
import type { AdminOrderItem } from "@/lib/ordering/admin-orders";
import type { OrderStatus } from "@/lib/ordering/types";

export async function GET() {
  const authResult = await requireAdminSession();
  if ("error" in authResult) return authResult.error;

  const sql = requireSql();
  const restaurant = firstRow<{ id: string }>(
    await sql`select id from restaurant limit 1`,
  );
  if (!restaurant) {
    return NextResponse.json({ orders: [], pendingCount: 0 });
  }

  const orderRows = rowsAsArray<{
    id: string;
    order_number: string;
    status: string;
    fulfillment_type: string;
    requested_time_type: string;
    requested_for: string | null;
    customer_name: string;
    customer_phone: string;
    customer_email: string | null;
    delivery_street: string | null;
    delivery_house_number: string | null;
    delivery_postal_code: string | null;
    delivery_city: string | null;
    delivery_floor_notes: string | null;
    delivery_zone_name: string | null;
    payment_method: string;
    subtotal_cents: number;
    delivery_fee_cents: number;
    total_cents: number;
    customer_notes: string | null;
    estimated_minutes: number | null;
    rejection_reason: string | null;
    created_at: string;
    updated_at: string;
  }>(
    await sql`
      select
        o.id, o.order_number, o.status, o.fulfillment_type,
        o.requested_time_type, o.requested_for,
        o.customer_name, o.customer_phone, o.customer_email,
        o.delivery_street, o.delivery_house_number, o.delivery_postal_code,
        o.delivery_city, o.delivery_floor_notes,
        dz.name as delivery_zone_name,
        o.payment_method, o.subtotal_cents, o.delivery_fee_cents, o.total_cents,
        o.customer_notes, o.estimated_minutes, o.rejection_reason,
        o.created_at, o.updated_at
      from customer_order o
      left join delivery_zone dz on dz.id = o.delivery_zone_id
      where o.restaurant_id = ${restaurant.id}
        and (
          o.status in (
            'pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery'
          )
          or (
            o.status in ('completed', 'cancelled')
            and o.created_at >= (now() at time zone 'Europe/Berlin')::date
              at time zone 'Europe/Berlin'
          )
        )
      order by o.created_at desc
    `,
  );

  const orderIds = orderRows.map((o) => o.id);
  const itemRows =
    orderIds.length > 0
      ? rowsAsArray<{
          id: string;
          order_id: string;
          name_snapshot: string;
          item_number_snapshot: string | null;
          unit_price_cents: number;
          vat_rate_snapshot: number;
          quantity: number;
          item_notes: string | null;
        }>(
          await sql`
            select id, order_id, name_snapshot, item_number_snapshot,
              unit_price_cents, vat_rate_snapshot, quantity, item_notes
            from order_item
            where order_id = any(${orderIds}::uuid[])
          `,
        )
      : [];

  const itemIds = itemRows.map((i) => i.id);
  const modRows =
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

  const modsByItem = new Map<string, AdminOrderItem["modifiers"]>();
  for (const m of modRows) {
    const list = modsByItem.get(m.order_item_id) ?? [];
    list.push({
      group_name_snapshot: m.group_name_snapshot,
      option_name_snapshot: m.option_name_snapshot,
      price_cents_snapshot: Number(m.price_cents_snapshot),
    });
    modsByItem.set(m.order_item_id, list);
  }

  const itemsByOrder = new Map<string, AdminOrderItem[]>();
  for (const item of itemRows) {
    const list = itemsByOrder.get(item.order_id) ?? [];
    list.push({
      id: item.id,
      name_snapshot: item.name_snapshot,
      item_number_snapshot: item.item_number_snapshot,
      unit_price_cents: Number(item.unit_price_cents),
      vat_rate_snapshot: Number(item.vat_rate_snapshot),
      quantity: item.quantity,
      item_notes: item.item_notes,
      modifiers: modsByItem.get(item.id) ?? [],
    });
    itemsByOrder.set(item.order_id, list);
  }

  const orders = orderRows.map((o) => ({
    ...o,
    status: o.status as OrderStatus,
    fulfillment_type: o.fulfillment_type as "pickup" | "delivery",
    subtotal_cents: Number(o.subtotal_cents),
    delivery_fee_cents: Number(o.delivery_fee_cents),
    total_cents: Number(o.total_cents),
    items: itemsByOrder.get(o.id) ?? [],
  }));

  const pendingCount = orders.filter((o) => o.status === "pending").length;

  return NextResponse.json({ orders, pendingCount });
}