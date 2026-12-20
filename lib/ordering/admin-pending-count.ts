import type { Sql } from "@/lib/db";
import { firstRow } from "@/lib/db";
import { isPostgresUndefinedColumn } from "@/lib/public/google-reviews";

export async function countPendingOrdersForAdminAlert(
  sql: Sql,
  restaurantId: string,
): Promise<number> {
  try {
    const row = firstRow<{ c: number }>(
      await sql`
        select count(*)::int as c
        from customer_order
        where restaurant_id = ${restaurantId}
          and status = 'pending'
          and (
            payment_method <> 'paypal'
            or coalesce(payment_status, 'unpaid') not in ('pending', 'failed')
          )
      `,
    );
    return row?.c ?? 0;
  } catch (err) {
    if (!isPostgresUndefinedColumn(err)) throw err;
    const row = firstRow<{ c: number }>(
      await sql`
        select count(*)::int as c
        from customer_order
        where restaurant_id = ${restaurantId}
          and status = 'pending'
      `,
    );
    return row?.c ?? 0;
  }
}