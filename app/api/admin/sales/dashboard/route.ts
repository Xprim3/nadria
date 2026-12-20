import { NextResponse } from "next/server";
import { buildSalesDashboardPayload } from "@/lib/admin/sales/dashboard-aggregate";
import {
  parseSalesDashboardFulfillment,
  parseSalesRangeFromSearchParams,
} from "@/lib/admin/sales/parse-request";
import { querySalesDashboardRaw } from "@/lib/admin/sales/queries";
import { requireAdminSession } from "@/lib/auth/admin-api";
import { firstRow, requireSql } from "@/lib/db";

export async function GET(request: Request) {
  const authResult = await requireAdminSession();
  if ("error" in authResult) return authResult.error;

  const url = new URL(request.url);
  const rangeResult = parseSalesRangeFromSearchParams(url.searchParams);
  if ("error" in rangeResult) {
    return NextResponse.json({ error: rangeResult.error }, { status: rangeResult.status });
  }

  const fulfillment = parseSalesDashboardFulfillment(url.searchParams);

  const sql = requireSql();
  const restaurant = firstRow<{ id: string }>(
    await sql`select id from restaurant limit 1`,
  );
  if (!restaurant) {
    return NextResponse.json(
      buildSalesDashboardPayload({
        range: rangeResult,
        currentRows: [],
        previousRows: [],
      }),
    );
  }

  const currentRows = await querySalesDashboardRaw(
    sql,
    restaurant.id,
    rangeResult,
    fulfillment,
  );

  const previousRange = {
    ...rangeResult,
    fromYmd: rangeResult.prevFromYmd,
    toYmd: rangeResult.prevToYmd,
    prevFromYmd: rangeResult.prevFromYmd,
    prevToYmd: rangeResult.prevToYmd,
    dayYmds: [],
    dayCount: rangeResult.dayCount,
  };

  const previousRows = await querySalesDashboardRaw(
    sql,
    restaurant.id,
    previousRange,
    fulfillment,
  );

  return NextResponse.json(
    buildSalesDashboardPayload({
      range: rangeResult,
      currentRows,
      previousRows,
    }),
  );
}