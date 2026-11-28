import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/server";

const handler = auth?.handler();

function authNotConfigured() {
  return NextResponse.json({ error: "Neon Auth is not configured." }, { status: 503 });
}

export const GET = handler?.GET ?? authNotConfigured;
export const POST = handler?.POST ?? authNotConfigured;
export const PUT = handler?.PUT ?? authNotConfigured;
export const PATCH = handler?.PATCH ?? authNotConfigured;
export const DELETE = handler?.DELETE ?? authNotConfigured;