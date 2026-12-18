import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth/admin-api";
import { menuApiError, readPatchMenuItemRequest } from "@/lib/admin/menu-api";
import { deleteMenuItemRecord, patchMenuItemRecord } from "@/lib/admin/menu-service";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  const authResult = await requireAdminSession();
  if ("error" in authResult) return authResult.error;

  try {
    const { id } = await context.params;
    const { patch, imageOptions } = await readPatchMenuItemRequest(request);
    const result = await patchMenuItemRecord(id, patch, imageOptions);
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
    await deleteMenuItemRecord(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return menuApiError(error);
  }
}