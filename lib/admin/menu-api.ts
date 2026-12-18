import { NextResponse } from "next/server";

export async function readJsonBody<T>(request: Request): Promise<T> {
  try {
    return (await request.json()) as T;
  } catch {
    throw new Error("Invalid JSON body.");
  }
}

export function menuApiError(error: unknown) {
  const message =
    error instanceof Error ? error.message : "Something went wrong.";
  const isClient =
    message.includes("not found") ||
    message.includes("Invalid") ||
    message.includes("required") ||
    message.includes("must");
  if (!isClient) {
    console.error("[admin-menu-api]", error);
  }
  const body = isClient ? message : "Something went wrong.";
  return NextResponse.json({ error: body }, { status: isClient ? 400 : 500 });
}