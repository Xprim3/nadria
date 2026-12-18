import { isAdminUserAllowed } from "@/lib/auth/admin-allowlist";
import { auth } from "@/lib/auth/server";

/** True when Neon Auth is configured and the user passes admin allowlist checks. */
export async function hasAdminSession(): Promise<boolean> {
  if (!auth) return false;
  const { data: session } = await auth.getSession();
  return isAdminUserAllowed(session?.user);
}