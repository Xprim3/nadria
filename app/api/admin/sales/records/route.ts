import { requireAdminSession } from "@/lib/auth/admin-api";
import { requireSql, rowsAsArray } from "@/lib/db";
import {
  parseSalesDashboardFulfillment,
  parseSalesRangeFromSearchParams,
} from "@/lib/admin/sales/parse-request";
import {
  type FinancialOrder,
  financialReport,
} from "@/lib/admin/sales/records";

export async function GET(request: Request) {
  const auth = await requireAdminSession();
  if ("error" in auth) return auth.error;
  const params = new URL(request.url).searchParams;
  const range = parseSalesRangeFromSearchParams(params);
  if ("error" in range) return Response.json(range, { status: 400 });
  const { fromYmd, toYmd } = range;
  const fulfillment = parseSalesDashboardFulfillment(params);
  if (
    params.get("range") !== "custom" ||
    params.get("fulfillment") !== fulfillment
  )
    return new Response(null, { status: 400 });
  const sql = requireSql();
  // One snapshot, including orders with missing items. Never export customer or webhook payloads.
  const orders = rowsAsArray<FinancialOrder>(
    await sql`
 select o.id,o.order_number,o.created_at,o.updated_at,o.paid_at,
 (o.created_at at time zone 'Europe/Berlin')::date::text as berlin_day,
 o.fulfillment_type,o.status,o.payment_method,o.payment_status,o.paypal_order_id,o.paypal_capture_id,
 o.subtotal_cents,o.delivery_fee_cents,o.total_cents,o.refunded_cents,
 coalesce((select jsonb_agg(jsonb_build_object(
 'id',i.id,'number',i.item_number_snapshot,'name',i.name_snapshot,
 'quantity',i.quantity,'unit_cents',i.unit_price_cents,'vat_percent',i.vat_rate_snapshot,
 'extras',coalesce((select jsonb_agg(jsonb_build_object('group',m.group_name_snapshot,'option',m.option_name_snapshot,'price_cents',m.price_cents_snapshot) order by m.id)
 from order_item_modifier m where m.order_item_id=i.id),'[]'::jsonb)) order by i.id)
 from order_item i where i.order_id=o.id),'[]'::jsonb) as items,
 coalesce((select jsonb_agg(jsonb_build_object('provider',e.provider,'id',e.event_id,'type',e.event_type,'received_at',e.received_at) order by e.received_at,e.id) from payment_event e where e.order_id=o.id),'[]'::jsonb) as events
 from customer_order o
 where o.restaurant_id=(select id from restaurant limit 1)
 and o.created_at >= (${fromYmd}::date::timestamp at time zone 'Europe/Berlin')
 and o.created_at < ((${toYmd}::date+1)::timestamp at time zone 'Europe/Berlin')
 and (${fulfillment}::text='all' or o.fulfillment_type=${fulfillment})
 order by o.created_at,o.id`,
  );
  return Response.json(financialReport(orders, fromYmd, toYmd, fulfillment), {
    headers: { "Cache-Control": "private, no-store" },
  });
}
