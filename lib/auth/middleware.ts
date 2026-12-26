import { NextRequest, NextResponse } from "next/server";
import { isAdminUserAllowed } from "@/lib/auth/admin-allowlist";
import { auth } from "@/lib/auth/server";
import { applyNonceCspToRequest } from "@/lib/security/csp";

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

function finalizeWithCsp(response: NextResponse, csp: string) {
  response.headers.set("Content-Security-Policy", csp);
  return response;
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
  const requestHeaders = new Headers(request.headers);
  const { csp } = applyNonceCspToRequest(requestHeaders);

  const requestWithCsp = new NextRequest(request, {
    headers: requestHeaders,
  });

  const { pathname } = requestWithCsp.nextUrl;
  let response: NextResponse;

  if (!pathname.startsWith("/admin")) {
    response = NextResponse.next({
      request: { headers: requestHeaders },
    });
    return finalizeWithCsp(response, csp);
  }

  if (!adminAuthMiddleware) {
    if (resolveAdminAuthFailure(pathname) === "redirect") {
      response = redirectToAdminLogin(requestWithCsp);
    } else {
      response = NextResponse.next({
        request: { headers: requestHeaders },
      });
    }
    return finalizeWithCsp(response, csp);
  }

  try {
    response = await adminAuthMiddleware(requestWithCsp);
  } catch {
    if (resolveAdminAuthFailure(pathname) === "redirect") {
      response = redirectToAdminLogin(requestWithCsp);
    } else {
      response = NextResponse.next({
        request: { headers: requestHeaders },
      });
    }
    return finalizeWithCsp(response, csp);
  }

  if (
    !isAdminLoginPath(pathname) &&
    resolveAdminAuthFailure(pathname) === "redirect"
  ) {
    const user = await sessionUserFromRequest(requestWithCsp);
    if (!isAdminUserAllowed(user)) {
      response = redirectToAdminLogin(requestWithCsp);
    }
  }

  return finalizeWithCsp(response, csp);
}