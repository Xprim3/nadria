import { isAdminUserAllowed } from "@/lib/auth/admin-allowlist";
import { readNeonAuthSessionWithoutCookieWrites } from "@/lib/auth/neon-session";
import {
  resolveAdminSessionUserFromAuthCalls,
  type AdminSessionUser,
} from "@/lib/auth/resolve-admin-user";
import { auth } from "@/lib/auth/server";

export type { AdminSessionUser };

/** Resolves the signed-in user for admin checks without crashing RSC on cookie refresh. */
export async function resolveAdminSessionUser(): Promise<AdminSessionUser | null> {
  return resolveAdminSessionUserFromAuthCalls(
    auth,
    readNeonAuthSessionWithoutCookieWrites,
  );
}

/** True when Neon Auth is configured and the user passes admin allowlist checks. */
export async function hasAdminSession(): Promise<boolean> {
  const user = await resolveAdminSessionUser();
  return isAdminUserAllowed(user);
}