import { netSalesCents } from "./revenue";
import type { Sql } from "@/lib/db";
import { rowsAsArray } from "@/lib/db";
import { isPostgresUndefinedColumn } from "@/lib/public/google-reviews";
import type { SalesDateRange } from "@/lib/admin/sales/date-range";
import type {
  SalesFulfillmentFilter,
  SalesPaymentFilter,
  SalesStatusFilter,
} from "@/lib/admin/sales/filters";
import {
  matchesPaymentFilter,
  matchesSearchQuery,
  normalizeSearchQuery,
} from "@/lib/admin/sales/filters";
import type { PaymentStatus } from "@/lib/ordering/payment-status";

export type SalesOrderListRow = {
  id: string;
  order_number: string;
  status: string;
  fulfillment_type: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  payment_method: string;
  payment_status: PaymentStatus | null;
  refunded_cents?: number;
  total_cents: number;
  created_at: string;
  updated_at: string;
};

export type SalesOrderDetailRow = SalesOrderListRow & {
  requested_time_type: string;
  requested_for: string | null;
  delivery_street: string | null;
  delivery_house_number: string | null;
  delivery_postal_code: string | null;
  delivery_city: string | null;
  delivery_floor_notes: string | null;
  delivery_zone_name: string | null;
  subtotal_cents: number;
  delivery_fee_cents: number;
  customer_notes: string | null;
  estimated_minutes: number | null;
  rejection_reason: string | null;
};

type SalesOrderRawRow = SalesOrderListRow & {
  berlin_ymd: string;
};

async function fetchSalesOrderRowsInRange(
  sql: Sql,
  restaurantId: string,
  fromYmd: string,
  toYmd: string,
  fulfillment: SalesFulfillmentFilter,
  withPaymentStatus: boolean,
): Promise<SalesOrderRawRow[]> {
  const berlinCreatedDate = `((o.created_at at time zone 'Europe/Berlin')::date)`;

  if (withPaymentStatus) {
    if (fulfillment === "all") {
      return rowsAsArray<SalesOrderRawRow>(
        await sql`
          select
            o.id,
            o.order_number,
            o.status,
            o.fulfillment_type,
            o.customer_name,
            o.customer_phone,
            o.customer_email,
            o.payment_method,
            o.payment_status,
            o.refunded_cents,
            o.total_cents,
            o.created_at,
            o.updated_at,
            to_char(((o.created_at at time zone 'Europe/Berlin')::date), 'YYYY-MM-DD') as berlin_ymd
          from customer_order o
          where o.restaurant_id = ${restaurantId}
            and ((o.created_at at time zone 'Europe/Berlin')::date) >= ${fromYmd}::date
            and ((o.created_at at time zone 'Europe/Berlin')::date) <= ${toYmd}::date
          order by o.created_at desc
        `,
      ).map(mapListRow);
    }
    return rowsAsArray<SalesOrderRawRow>(
      await sql`
        select
          o.id,
          o.order_number,
          o.status,
          o.fulfillment_type,
          o.customer_name,
          o.customer_phone,
          o.customer_email,
          o.payment_method,
          o.payment_status,
          o.refunded_cents,
          o.total_cents,
          o.created_at,
          o.updated_at,
          to_char(((o.created_at at time zone 'Europe/Berlin')::date), 'YYYY-MM-DD') as berlin_ymd
        from customer_order o
        where o.restaurant_id = ${restaurantId}
          and ((o.created_at at time zone 'Europe/Berlin')::date) >= ${fromYmd}::date
          and ((o.created_at at time zone 'Europe/Berlin')::date) <= ${toYmd}::date
          and o.fulfillment_type = ${fulfillment}
        order by o.created_at desc
      `,
    ).map(mapListRow);
  }

  void berlinCreatedDate;
  const legacyRows =
    fulfillment === "all"
      ? rowsAsArray<Omit<SalesOrderRawRow, "payment_status"> & { payment_status?: null }>(
          await sql`
            select
              o.id,
              o.order_number,
              o.status,
              o.fulfillment_type,
              o.customer_name,
              o.customer_phone,
              o.customer_email,
              o.payment_method,
              o.total_cents,
              o.created_at,
              o.updated_at,
              to_char(((o.created_at at time zone 'Europe/Berlin')::date), 'YYYY-MM-DD') as berlin_ymd
            from customer_order o
            where o.restaurant_id = ${restaurantId}
              and ((o.created_at at time zone 'Europe/Berlin')::date) >= ${fromYmd}::date
              and ((o.created_at at time zone 'Europe/Berlin')::date) <= ${toYmd}::date
            order by o.created_at desc
          `,
        )
      : rowsAsArray<Omit<SalesOrderRawRow, "payment_status"> & { payment_status?: null }>(
          await sql`
            select
              o.id,
              o.order_number,
              o.status,
              o.fulfillment_type,
              o.customer_name,
              o.customer_phone,
              o.customer_email,
              o.payment_method,
              o.total_cents,
              o.created_at,
              o.updated_at,
              to_char(((o.created_at at time zone 'Europe/Berlin')::date), 'YYYY-MM-DD') as berlin_ymd
            from customer_order o
            where o.restaurant_id = ${restaurantId}
              and ((o.created_at at time zone 'Europe/Berlin')::date) >= ${fromYmd}::date
              and ((o.created_at at time zone 'Europe/Berlin')::date) <= ${toYmd}::date
              and o.fulfillment_type = ${fulfillment}
            order by o.created_at desc
          `,
        );

  return legacyRows.map((row) =>
    mapListRow({
      ...row,
      payment_status: null,
    }),
  );
}

function mapListRow(row: SalesOrderRawRow): SalesOrderRawRow {
  return {
    ...row,
    total_cents: Number(row.total_cents),
    payment_status: (row.payment_status as PaymentStatus | null) ?? null,
  };
}

export async function querySalesOrdersForList(
  sql: Sql,
  restaurantId: string,
  range: SalesDateRange,
  filters: {
    status: SalesStatusFilter;
    fulfillment: SalesFulfillmentFilter;
    payment: SalesPaymentFilter;
    search: string | null;
    page: number;
    pageSize: number;
    exportAll?: boolean;
  },
): Promise<{
  rows: SalesOrderListRow[];
  totalCount: number;
  totalRevenueCents: number;
}> {
  let rawRows: SalesOrderRawRow[];
  try {
    rawRows = await fetchSalesOrderRowsInRange(
      sql,
      restaurantId,
      range.fromYmd,
      range.toYmd,
      filters.fulfillment,
      true,
    );
  } catch (err) {
    if (!isPostgresUndefinedColumn(err)) throw err;
    rawRows = await fetchSalesOrderRowsInRange(
      sql,
      restaurantId,
      range.fromYmd,
      range.toYmd,
      filters.fulfillment,
      false,
    );
  }

  const q = normalizeSearchQuery(filters.search);
  const filtered = rawRows.filter((row) => {
    if (filters.status !== "all" && row.status !== filters.status) return false;
    if (
      !matchesPaymentFilter(filters.payment, row.payment_method, row.payment_status)
    ) {
      return false;
    }
    return matchesSearchQuery(q, row);
  });

  const totalRevenueCents = filtered.reduce((sum, row) => sum + netSalesCents(row), 0);
  const totalCount = filtered.length;

  const page = Math.max(1, filters.page);
  const pageSize = Math.min(100, Math.max(1, filters.pageSize));
  const start = (page - 1) * pageSize;
  const pageRows = filters.exportAll ? filtered : filtered.slice(start, start + pageSize);

  return {
    rows: pageRows.map(({ berlin_ymd, ...row }) => {
      void berlin_ymd;
      return row;
    }),
    totalCount,
    totalRevenueCents,
  };
}

export async function querySalesOrdersForExport(
  sql: Sql,
  restaurantId: string,
  range: SalesDateRange,
  filters: {
    status: SalesStatusFilter;
    fulfillment: SalesFulfillmentFilter;
    payment: SalesPaymentFilter;
    search: string | null;
  },
): Promise<SalesOrderListRow[]> {
  const result = await querySalesOrdersForList(sql, restaurantId, range, {
    ...filters,
    page: 1,
    pageSize: 100,
    exportAll: true,
  });
  return result.rows;
}

export async function querySalesDashboardRaw(
  sql: Sql,
  restaurantId: string,
  range: SalesDateRange,
  fulfillment: SalesFulfillmentFilter,
): Promise<
  {
    status: string;
    fulfillment_type: string;
    payment_method: string;
    payment_status: PaymentStatus | null;
    refunded_cents?: number;
    total_cents: number;
    berlin_ymd: string;
  }[]
> {
  let rawRows: SalesOrderRawRow[];
  try {
    rawRows = await fetchSalesOrderRowsInRange(
      sql,
      restaurantId,
      range.fromYmd,
      range.toYmd,
      fulfillment,
      true,
    );
  } catch (err) {
    if (!isPostgresUndefinedColumn(err)) throw err;
    rawRows = await fetchSalesOrderRowsInRange(
      sql,
      restaurantId,
      range.fromYmd,
      range.toYmd,
      fulfillment,
      false,
    );
  }

  return rawRows.map((row) => ({
    status: row.status,
    fulfillment_type: row.fulfillment_type,
    payment_method: row.payment_method,
    payment_status: row.payment_status,
    refunded_cents: row.refunded_cents,
    total_cents: row.total_cents,
    berlin_ymd: row.berlin_ymd,
  }));
}

export async function querySalesOrderDetail(
  sql: Sql,
  restaurantId: string,
  orderId: string,
): Promise<SalesOrderDetailRow | null> {
  try {
    const row = rowsAsArray<Record<string, unknown>>(
      await sql`
        select
          o.id,
          o.order_number,
          o.status,
          o.fulfillment_type,
          o.requested_time_type,
          o.requested_for,
          o.customer_name,
          o.customer_phone,
          o.customer_email,
          o.delivery_street,
          o.delivery_house_number,
          o.delivery_postal_code,
          o.delivery_city,
          o.delivery_floor_notes,
          dz.name as delivery_zone_name,
          o.payment_method,
          o.payment_status,
          o.subtotal_cents,
          o.delivery_fee_cents,
          o.total_cents,
          o.customer_notes,
          o.estimated_minutes,
          o.rejection_reason,
          o.created_at,
          o.updated_at
        from customer_order o
        left join delivery_zone dz on dz.id = o.delivery_zone_id
        where o.restaurant_id = ${restaurantId}
          and o.id = ${orderId}::uuid
        limit 1
      `,
    )[0];
    if (!row) return null;
    return mapDetailRow(row);
  } catch (err) {
    if (!isPostgresUndefinedColumn(err)) throw err;
    const row = rowsAsArray<Record<string, unknown>>(
      await sql`
        select
          o.id,
          o.order_number,
          o.status,
          o.fulfillment_type,
          o.requested_time_type,
          o.requested_for,
          o.customer_name,
          o.customer_phone,
          o.customer_email,
          o.delivery_street,
          o.delivery_house_number,
          o.delivery_postal_code,
          o.delivery_city,
          o.delivery_floor_notes,
          dz.name as delivery_zone_name,
          o.payment_method,
          o.subtotal_cents,
          o.delivery_fee_cents,
          o.total_cents,
          o.customer_notes,
          o.estimated_minutes,
          o.rejection_reason,
          o.created_at,
          o.updated_at
        from customer_order o
        left join delivery_zone dz on dz.id = o.delivery_zone_id
        where o.restaurant_id = ${restaurantId}
          and o.id = ${orderId}::uuid
        limit 1
      `,
    )[0];
    if (!row) return null;
    return { ...mapDetailRow(row), payment_status: null };
  }
}

function mapDetailRow(row: Record<string, unknown>): SalesOrderDetailRow {
  return {
    id: String(row.id),
    order_number: String(row.order_number),
    status: String(row.status),
    fulfillment_type: String(row.fulfillment_type),
    requested_time_type: String(row.requested_time_type),
    requested_for: (row.requested_for as string | null) ?? null,
    customer_name: String(row.customer_name),
    customer_phone: String(row.customer_phone),
    customer_email: (row.customer_email as string | null) ?? null,
    delivery_street: (row.delivery_street as string | null) ?? null,
    delivery_house_number: (row.delivery_house_number as string | null) ?? null,
    delivery_postal_code: (row.delivery_postal_code as string | null) ?? null,
    delivery_city: (row.delivery_city as string | null) ?? null,
    delivery_floor_notes: (row.delivery_floor_notes as string | null) ?? null,
    delivery_zone_name: (row.delivery_zone_name as string | null) ?? null,
    payment_method: String(row.payment_method),
    payment_status: (row.payment_status as PaymentStatus | null) ?? null,
    subtotal_cents: Number(row.subtotal_cents),
    delivery_fee_cents: Number(row.delivery_fee_cents),
    total_cents: Number(row.total_cents),
    customer_notes: (row.customer_notes as string | null) ?? null,
    estimated_minutes:
      row.estimated_minutes === null || row.estimated_minutes === undefined
        ? null
        : Number(row.estimated_minutes),
    rejection_reason: (row.rejection_reason as string | null) ?? null,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

export async function fetchSalesOrderItems(
  sql: Sql,
  orderId: string,
): Promise<
  {
    id: string;
    name_snapshot: string;
    item_number_snapshot: string | null;
    unit_price_cents: number;
    quantity: number;
    item_notes: string | null;
    modifiers: {
      group_name_snapshot: string;
      option_name_snapshot: string;
      price_cents_snapshot: number;
    }[];
  }[]
> {
  const itemRows = rowsAsArray<{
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
      where order_id = ${orderId}::uuid
      order by id
    `,
  );

  const itemIds = itemRows.map((r) => r.id);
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

  const modsByItem = new Map<
    string,
    {
      group_name_snapshot: string;
      option_name_snapshot: string;
      price_cents_snapshot: number;
    }[]
  >();
  for (const m of modRows) {
    const list = modsByItem.get(m.order_item_id) ?? [];
    list.push({
      group_name_snapshot: m.group_name_snapshot,
      option_name_snapshot: m.option_name_snapshot,
      price_cents_snapshot: Number(m.price_cents_snapshot),
    });
    modsByItem.set(m.order_item_id, list);
  }

  return itemRows.map((item) => ({
    ...item,
    unit_price_cents: Number(item.unit_price_cents),
    quantity: Number(item.quantity),
    modifiers: modsByItem.get(item.id) ?? [],
  }));
}