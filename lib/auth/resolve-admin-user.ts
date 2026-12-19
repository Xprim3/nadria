import type { SessionData } from "@neon/auth/server";
import { isNeonAuthCookieWriteError } from "@/lib/auth/neon-session";

export type AdminSessionUser = NonNullable<SessionData["user"]>;

type AuthGetSession = () => Promise<{ data: SessionData | null }>;

/**
 * Core admin session resolution: prefers `getSession` (can refresh cookies in route handlers),
 * falls back to a read-only session lookup when Next.js forbids cookie writes during RSC.
 */
export async function resolveAdminSessionUserFromAuthCalls(
  auth: { getSession: AuthGetSession } | null,
  readWithoutCookieWrites: () => Promise<SessionData | null>,
): Promise<AdminSessionUser | null> {
  if (!auth) return null;

  try {
    const { data: session } = await auth.getSession();
    return session?.user ?? null;
  } catch (error) {
    if (!isNeonAuthCookieWriteError(error)) throw error;
    const fallback = await readWithoutCookieWrites();
    return fallback?.user ?? null;
  }
}