import type { Sql } from "@/lib/db";
import { rowsAsArray } from "@/lib/db";
import { isPostgresUndefinedColumn } from "@/lib/public/google-reviews";
import type { PaymentStatus } from "@/lib/ordering/payment-status";

export type AdminOrderDbRow = {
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
  payment_status: PaymentStatus | null;
  refunded_cents: number | null;
  subtotal_cents: number;
  delivery_fee_cents: number;
  total_cents: number;
  customer_notes: string | null;
  estimated_minutes: number | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
};

async function queryAdminOrdersWithPayment(
  sql: Sql,
  restaurantId: string,
): Promise<AdminOrderDbRow[]> {
  const rows = rowsAsArray<
    AdminOrderDbRow & {
      payment_status: string | null;
      refunded_cents: number | null;
    }
  >(
    await sql`
      select
        o.id, o.order_number, o.status, o.fulfillment_type,
        o.requested_time_type, o.requested_for,
        o.customer_name, o.customer_phone, o.customer_email,
        o.delivery_street, o.delivery_house_number, o.delivery_postal_code,
        o.delivery_city, o.delivery_floor_notes,
        dz.name as delivery_zone_name,
        o.payment_method, o.payment_status, o.refunded_cents,
        o.subtotal_cents, o.delivery_fee_cents, o.total_cents,
        o.customer_notes, o.estimated_minutes, o.rejection_reason,
        o.created_at, o.updated_at
      from customer_order o
      left join delivery_zone dz on dz.id = o.delivery_zone_id
      where o.restaurant_id = ${restaurantId}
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

  return rows.map((row) => ({
    ...row,
    payment_status: row.payment_status as PaymentStatus | null,
    refunded_cents:
      row.refunded_cents === null || row.refunded_cents === undefined
        ? null
        : Number(row.refunded_cents),
  }));
}

async function queryAdminOrdersLegacy(
  sql: Sql,
  restaurantId: string,
): Promise<AdminOrderDbRow[]> {
  const rows = rowsAsArray<Omit<AdminOrderDbRow, "payment_status" | "refunded_cents">>(
    await sql`
      select
        o.id, o.order_number, o.status, o.fulfillment_type,
        o.requested_time_type, o.requested_for,
        o.customer_name, o.customer_phone, o.customer_email,
        o.delivery_street, o.delivery_house_number, o.delivery_postal_code,
        o.delivery_city, o.delivery_floor_notes,
        dz.name as delivery_zone_name,
        o.payment_method,
        o.subtotal_cents, o.delivery_fee_cents, o.total_cents,
        o.customer_notes, o.estimated_minutes, o.rejection_reason,
        o.created_at, o.updated_at
      from customer_order o
      left join delivery_zone dz on dz.id = o.delivery_zone_id
      where o.restaurant_id = ${restaurantId}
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

  return rows.map((row) => ({
    ...row,
    payment_status: null,
    refunded_cents: null,
  }));
}

export async function fetchAdminOrderRows(
  sql: Sql,
  restaurantId: string,
): Promise<AdminOrderDbRow[]> {
  try {
    return await queryAdminOrdersWithPayment(sql, restaurantId);
  } catch (err) {
    if (!isPostgresUndefinedColumn(err)) throw err;
    return queryAdminOrdersLegacy(sql, restaurantId);
  }
}