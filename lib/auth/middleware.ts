import { type NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/server";

const adminAuthMiddleware =
  auth?.middleware({
    loginUrl: "/admin/login",
  }) ?? null;

export function isAdminLoginPath(pathname: string) {
  return pathname === "/admin/login" || pathname.startsWith("/admin/login/");
}

/** When auth is missing or verification fails, deny access to protected admin routes. */
export function resolveAdminAuthFailure(pathname: string): "allow" | "redirect" {
  if (!pathname.startsWith("/admin")) return "allow";
  if (isAdminLoginPath(pathname)) return "allow";
  return "redirect";
}

function redirectToAdminLogin(request: NextRequest) {
  const url = request.nextUrl.clone();
  url.pathname = "/admin/login";
  url.search = "";
  return NextResponse.redirect(url);
}

export async function updateSession(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (!pathname.startsWith("/admin")) {
    return NextResponse.next({ request });
  }

  if (!adminAuthMiddleware) {
    if (resolveAdminAuthFailure(pathname) === "redirect") {
      return redirectToAdminLogin(request);
    }
    return NextResponse.next({ request });
  }

  try {
    return await adminAuthMiddleware(request);
  } catch {
    if (resolveAdminAuthFailure(pathname) === "redirect") {
      return redirectToAdminLogin(request);
    }
    return NextResponse.next({ request });
  }
}