import { auth } from "@/lib/auth/server";

/** True when Neon Auth is configured and the request has a logged-in user. */
export async function hasAdminSession(): Promise<boolean> {
  if (!auth) return false;
  const { data: session } = await auth.getSession();
  return Boolean(session?.user);
}