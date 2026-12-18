import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth/admin-api";
import { firstRow, requireSql } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const authResult = await requireAdminSession();
  if ("error" in authResult) return authResult.error;

  const sql = requireSql();
  const restaurant = firstRow<{ id: string }>(
    await sql`select id from restaurant limit 1`,
  );
  if (!restaurant) {
    return NextResponse.json(
      { pendingOrders: 0, pendingReservations: 0 },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  const [ordersCount, reservationsCount] = await Promise.all([
    firstRow<{ c: number }>(
      await sql`
        select count(*)::int as c
        from customer_order
        where restaurant_id = ${restaurant.id}
          and status = 'pending'
      `,
    ),
    firstRow<{ c: number }>(
      await sql`
        select count(*)::int as c
        from table_reservation
        where restaurant_id = ${restaurant.id}
          and status = 'pending'
      `,
    ),
  ]);

  return NextResponse.json(
    {
      pendingOrders: ordersCount?.c ?? 0,
      pendingReservations: reservationsCount?.c ?? 0,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}