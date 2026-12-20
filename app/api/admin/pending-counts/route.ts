import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth/admin-api";
import { firstRow, requireSql } from "@/lib/db";
import { countPendingOrdersForAdminAlert } from "@/lib/ordering/admin-pending-count";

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

  const [pendingOrders, reservationsCount] = await Promise.all([
    countPendingOrdersForAdminAlert(sql, restaurant.id),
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
      pendingOrders,
      pendingReservations: reservationsCount?.c ?? 0,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}