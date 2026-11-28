"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth, requireAuth } from "@/lib/auth/server";

export async function signInWithEmail(
  _prevState: { error: string } | null,
  formData: FormData,
) {
  const email = formData.get("email");
  const password = formData.get("password");
  if (typeof email !== "string" || typeof password !== "string") {
    return { error: "Email and password are required." };
  }

  const auth = requireAuth();
  const { error } = await auth.signIn.email({ email: email.trim(), password });

  if (error) {
    return { error: error.message || "Sign-in failed." };
  }

  const next = formData.get("next");
  const destination =
    typeof next === "string" && next.startsWith("/admin") ? next : "/admin";
  redirect(destination);
}

export async function signOut() {
  if (auth) {
    await auth.signOut();
  }
  revalidatePath("/", "layout");
  redirect("/admin/login");
}