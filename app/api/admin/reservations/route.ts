import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth/admin-api";
import { firstRow, requireSql, rowsAsArray } from "@/lib/db";
import type { AdminReservationRow } from "@/lib/reservations/admin-reservations";
import { RESERVATION_STATUSES } from "@/lib/reservations/types";

export async function GET(request: Request) {
  const authResult = await requireAdminSession();
  if ("error" in authResult) return authResult.error;

  const url = new URL(request.url);
  const statusFilter = url.searchParams.get("status");
  if (
    statusFilter &&
    !RESERVATION_STATUSES.includes(
      statusFilter as (typeof RESERVATION_STATUSES)[number],
    )
  ) {
    return NextResponse.json({ error: "Invalid status filter." }, { status: 400 });
  }

  const sql = requireSql();
  const restaurant = firstRow<{ id: string }>(
    await sql`select id from restaurant limit 1`,
  );
  if (!restaurant) {
    return NextResponse.json({ reservations: [], pendingCount: 0 });
  }

  const rows = rowsAsArray<AdminReservationRow>(
    statusFilter
      ? await sql`
          select
            id, reservation_number, status, reservation_date, reservation_time,
            party_size, customer_name, customer_phone, customer_email,
            notes, admin_note, created_at, updated_at
          from table_reservation
          where restaurant_id = ${restaurant.id}
            and status = ${statusFilter}
          order by reservation_date asc, reservation_time asc, created_at desc
        `
      : await sql`
          select
            id, reservation_number, status, reservation_date, reservation_time,
            party_size, customer_name, customer_phone, customer_email,
            notes, admin_note, created_at, updated_at
          from table_reservation
          where restaurant_id = ${restaurant.id}
          order by reservation_date asc, reservation_time asc, created_at desc
        `,
  );

  const pendingCount = rows.filter((r) => r.status === "pending").length;

  return NextResponse.json({ reservations: rows, pendingCount });
}