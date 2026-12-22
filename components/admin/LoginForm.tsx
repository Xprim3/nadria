"use client";

import { signInWithEmail } from "@/app/actions/auth";
import {
  AdminButton,
  AdminField,
  AdminInput,
} from "@/components/admin/ui";
import { useSearchParams } from "next/navigation";
import { useActionState } from "react";

export function LoginForm() {
  const searchParams = useSearchParams();
  const next = searchParams.get("next");
  const [state, formAction, isPending] = useActionState(signInWithEmail, null);

  return (
    <form action={formAction} className="space-y-4">
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <AdminField label="Email" id="email">
        <AdminInput
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
        />
      </AdminField>
      <AdminField label="Password" id="password">
        <AdminInput
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
      </AdminField>
      {state?.error ? (
        <p
          className="rounded-control border border-status-danger-border bg-status-danger-bg px-3 py-2 text-admin-body text-status-danger-text"
          role="alert"
        >
          {state.error}
        </p>
      ) : null}
      <AdminButton
        type="submit"
        variant="primary"
        className="w-full"
        pending={isPending}
      >
        {isPending ? "Signing in..." : "Log in"}
      </AdminButton>
    </form>
  );
}