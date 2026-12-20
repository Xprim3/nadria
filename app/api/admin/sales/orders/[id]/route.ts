import { NextResponse } from "next/server";
import {
  fetchSalesOrderItems,
  querySalesOrderDetail,
} from "@/lib/admin/sales/queries";
import { requireAdminSession } from "@/lib/auth/admin-api";
import { firstRow, requireSql } from "@/lib/db";
import { isUuid } from "@/lib/validate-uuid";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const authResult = await requireAdminSession();
  if ("error" in authResult) return authResult.error;

  const { id } = await params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "Invalid order id." }, { status: 400 });
  }

  const sql = requireSql();
  const restaurant = firstRow<{ id: string }>(
    await sql`select id from restaurant limit 1`,
  );
  if (!restaurant) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const order = await querySalesOrderDetail(sql, restaurant.id, id);
  if (!order) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const items = await fetchSalesOrderItems(sql, id);

  return NextResponse.json({ order, items });
}