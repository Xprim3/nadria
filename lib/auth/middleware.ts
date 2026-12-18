import { type NextRequest, NextResponse } from "next/server";
import { isAdminUserAllowed } from "@/lib/auth/admin-allowlist";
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

async function sessionUserFromRequest(request: NextRequest) {
  if (!auth) return null;
  const cookie = request.headers.get("cookie");
  if (!cookie) return null;
  try {
    const sessionUrl = new URL("/api/auth/get-session", request.url);
    const response = await fetch(sessionUrl, {
      headers: { cookie },
      cache: "no-store",
    });
    if (!response.ok) return null;
    const payload = (await response.json()) as {
      user?: { email?: string | null; banned?: boolean | null };
    };
    return payload.user ?? null;
  } catch {
    return null;
  }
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

  let response: NextResponse;
  try {
    response = await adminAuthMiddleware(request);
  } catch {
    if (resolveAdminAuthFailure(pathname) === "redirect") {
      return redirectToAdminLogin(request);
    }
    return NextResponse.next({ request });
  }

  if (
    !isAdminLoginPath(pathname) &&
    resolveAdminAuthFailure(pathname) === "redirect"
  ) {
    const user = await sessionUserFromRequest(request);
    if (!isAdminUserAllowed(user)) {
      return redirectToAdminLogin(request);
    }
  }

  return response;
}