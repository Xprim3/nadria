import { NextResponse } from "next/server";
import { isAdminUserAllowed } from "@/lib/auth/admin-allowlist";
import { auth } from "@/lib/auth/server";

export async function requireAdminSession() {
  if (!auth) {
    return {
      error: NextResponse.json(
        { error: "Auth is not configured." },
        { status: 503 },
      ),
    } as const;
  }
  const { data: session } = await auth.getSession();
  if (!session?.user) {
    return {
      error: NextResponse.json({ error: "Unauthorized." }, { status: 401 }),
    } as const;
  }
  if (!isAdminUserAllowed(session.user)) {
    return {
      error: NextResponse.json({ error: "Forbidden." }, { status: 403 }),
    } as const;
  }
  return { session } as const;
}