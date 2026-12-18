import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth/admin-api";
import { menuApiError, readJsonBody } from "@/lib/admin/menu-api";
import {
  deleteCategoryRecord,
  patchCategoryRecord,
} from "@/lib/admin/menu-service";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  const authResult = await requireAdminSession();
  if ("error" in authResult) return authResult.error;

  try {
    const { id } = await context.params;
    const body = await readJsonBody<{
      name?: string;
      description?: string | null;
    }>(request);
    const result = await patchCategoryRecord(id, body);
    return NextResponse.json(result);
  } catch (error) {
    return menuApiError(error);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const authResult = await requireAdminSession();
  if ("error" in authResult) return authResult.error;

  try {
    const { id } = await context.params;
    await deleteCategoryRecord(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return menuApiError(error);
  }
}