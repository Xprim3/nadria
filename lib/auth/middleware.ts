import { type NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/server";

const adminAuthMiddleware =
  auth?.middleware({
    loginUrl: "/admin/login",
  }) ?? null;

export async function updateSession(request: NextRequest) {
  if (!adminAuthMiddleware) {
    return NextResponse.next({ request });
  }

  const { pathname } = request.nextUrl;
  if (!pathname.startsWith("/admin")) {
    return NextResponse.next({ request });
  }

  try {
    return await adminAuthMiddleware(request);
  } catch {
    return NextResponse.next({ request });
  }
}