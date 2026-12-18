import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth/admin-api";
import { menuApiError, readJsonBody } from "@/lib/admin/menu-api";
import {
  reorderMenuRecord,
  type ReorderInput,
} from "@/lib/admin/menu-service";

export async function POST(request: Request) {
  const authResult = await requireAdminSession();
  if ("error" in authResult) return authResult.error;

  try {
    const body = await readJsonBody<ReorderInput>(request);
    const result = await reorderMenuRecord(body);
    return NextResponse.json(result ?? { ok: true });
  } catch (error) {
    return menuApiError(error);
  }
}