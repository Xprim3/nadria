import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth/admin-api";
import { firstRow, requireSql, rowsAsArray } from "@/lib/db";
import type { AdminOrderItem } from "@/lib/ordering/admin-orders";
import { fetchAdminOrderRows } from "@/lib/ordering/fetch-admin-order-rows";
import {
  adminPendingCountsTowardAlert,
  isOrderVisibleInAdminQueues,
} from "@/lib/ordering/payment-status";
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

  const orderRowsRaw = await fetchAdminOrderRows(sql, restaurant.id);
  const orderRows = orderRowsRaw.filter((o) =>
    isOrderVisibleInAdminQueues({
      payment_method: o.payment_method,
      payment_status: o.payment_status,
    }),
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

  const pendingCount = orders.filter((o) =>
    adminPendingCountsTowardAlert({
      status: o.status,
      payment_method: o.payment_method,
      payment_status: o.payment_status ?? null,
    }),
  ).length;

  return NextResponse.json({ orders, pendingCount });
}