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
  const status =
    message.includes("not found") || message.includes("Invalid")
      ? 400
      : 500;
  return NextResponse.json({ error: message }, { status });
}