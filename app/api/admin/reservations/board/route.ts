import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth/admin-api";
import { requireSql } from "@/lib/db";
import { parseBoardQuery } from "@/lib/reservations/board";
import { loadBookingPage } from "@/lib/reservations/load-board";

export async function POST(request: Request) {
  const authResult = await requireAdminSession();
  if ("error" in authResult) return authResult.error;

  // Keep guest searches out of URLs and access logs.
  const query = parseBoardQuery(new URLSearchParams(await request.text()));
  if (!query)
    return NextResponse.json(
      { error: "Invalid reservation filters." },
      { status: 400 },
    );
  return NextResponse.json(await loadBookingPage(requireSql(), query), {
    headers: { "Cache-Control": "private, no-store" },
  });
}
