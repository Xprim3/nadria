import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth/admin-api";
import { menuApiError, readJsonBody } from "@/lib/admin/menu-api";
import {
  createMenuItemRecord,
  type CreateMenuItemInput,
} from "@/lib/admin/menu-service";

export async function POST(request: Request) {
  const authResult = await requireAdminSession();
  if ("error" in authResult) return authResult.error;

  try {
    const body = await readJsonBody<CreateMenuItemInput>(request);
    const result = await createMenuItemRecord(body);
    return NextResponse.json(result);
  } catch (error) {
    return menuApiError(error);
  }
}