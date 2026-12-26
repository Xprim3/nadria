"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { sanitizeAdminRedirect } from "@/lib/auth/admin-redirect";
import { checkLoginRateLimit } from "@/lib/auth/login-rate-limit";
import { auth, requireAuth } from "@/lib/auth/server";
import { getClientIp } from "@/lib/security/client-ip";

const INVALID_LOGIN = "Invalid email or password.";

export async function signInWithEmail(
  _prevState: { error: string } | null,
  formData: FormData,
) {
  const headerStore = await headers();
  const ip = getClientIp(headerStore);
  const rate = await checkLoginRateLimit(`login:ip:${ip}`);
  if (!rate.ok) {
    return { error: "Too many attempts. Please try again later." };
  }

  const email = formData.get("email");
  const password = formData.get("password");
  if (typeof email !== "string" || typeof password !== "string") {
    return { error: INVALID_LOGIN };
  }

  const auth = requireAuth();
  const { error } = await auth.signIn.email({ email: email.trim(), password });

  if (error) {
    return { error: INVALID_LOGIN };
  }

  const destination = sanitizeAdminRedirect(formData.get("next"));
  redirect(destination);
}

export async function signOut() {
  if (auth) {
    await auth.signOut();
  }
  revalidatePath("/", "layout");
  redirect("/admin/login");
}