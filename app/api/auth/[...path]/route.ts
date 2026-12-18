import { NextResponse } from "next/server";
import {
  isAuthProxyPathAllowed,
  normalizeAuthProxySubpath,
} from "@/lib/auth/auth-proxy";
import { auth } from "@/lib/auth/server";

const handler = auth?.handler();

function authNotConfigured() {
  return NextResponse.json({ error: "Neon Auth is not configured." }, { status: 503 });
}

type RouteContext = { params: Promise<{ path: string[] }> };

function forbidden() {
  return NextResponse.json({ error: "Forbidden." }, { status: 403 });
}

function guard(
  method: string,
  fn: ((request: Request, context: RouteContext) => Promise<Response>) | undefined,
) {
  if (!fn) return authNotConfigured;
  return async (request: Request, context: RouteContext) => {
    const { path } = await context.params;
    const subpath = normalizeAuthProxySubpath(path);
    if (!isAuthProxyPathAllowed(subpath, method)) {
      return forbidden();
    }
    return fn(request, context);
  };
}

export const GET = guard("GET", handler?.GET);
export const POST = guard("POST", handler?.POST);
export const PUT = guard("PUT", handler?.PUT);
export const PATCH = guard("PATCH", handler?.PATCH);
export const DELETE = guard("DELETE", handler?.DELETE);