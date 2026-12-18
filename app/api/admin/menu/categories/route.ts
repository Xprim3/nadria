import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth/admin-api";
import { menuApiError, readJsonBody } from "@/lib/admin/menu-api";
import { createCategoryRecord } from "@/lib/admin/menu-service";

export async function POST(request: Request) {
  const authResult = await requireAdminSession();
  if ("error" in authResult) return authResult.error;

  try {
    const body = await readJsonBody<{ name: string; description?: string | null }>(
      request,
    );
    const category = await createCategoryRecord(body);
    return NextResponse.json({ category });
  } catch (error) {
    return menuApiError(error);
  }
}