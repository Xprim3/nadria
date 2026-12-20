import { NextResponse } from "next/server";
import {
  parseSalesListFilters,
  parseSalesRangeFromSearchParams,
} from "@/lib/admin/sales/parse-request";
import {
  querySalesOrdersForExport,
  querySalesOrdersForList,
} from "@/lib/admin/sales/queries";
import { salesCsvFilename, salesOrdersToCsv } from "@/lib/admin/sales/csv";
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

  const filters = parseSalesListFilters(url.searchParams);
  const format = url.searchParams.get("format");

  const sql = requireSql();
  const restaurant = firstRow<{ id: string }>(
    await sql`select id from restaurant limit 1`,
  );
  if (!restaurant) {
    if (format === "csv") {
      return new NextResponse(salesOrdersToCsv([]), {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="${salesCsvFilename(rangeResult.fromYmd, rangeResult.toYmd)}"`,
        },
      });
    }
    return NextResponse.json({
      range: rangeResult,
      orders: [],
      totalCount: 0,
      totalRevenueCents: 0,
      page: filters.page,
      pageSize: filters.pageSize,
    });
  }

  if (format === "csv") {
    const rows = await querySalesOrdersForExport(sql, restaurant.id, rangeResult, filters);
    const body = salesOrdersToCsv(rows);
    return new NextResponse(body, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${salesCsvFilename(rangeResult.fromYmd, rangeResult.toYmd)}"`,
      },
    });
  }

  const result = await querySalesOrdersForList(
    sql,
    restaurant.id,
    rangeResult,
    filters,
  );

  return NextResponse.json({
    range: rangeResult,
    orders: result.rows,
    totalCount: result.totalCount,
    totalRevenueCents: result.totalRevenueCents,
    page: Math.max(1, filters.page),
    pageSize: Math.min(100, Math.max(1, filters.pageSize)),
  });
}