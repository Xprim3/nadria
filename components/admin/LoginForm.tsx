"use client";

import { signInWithEmail } from "@/app/actions/auth";
import { inputClass } from "@/components/admin/AdminUi";
import { useSearchParams } from "next/navigation";
import { useActionState } from "react";

export function LoginForm() {
  const searchParams = useSearchParams();
  const next = searchParams.get("next");
  const [state, formAction, isPending] = useActionState(signInWithEmail, null);

  return (
    <form action={formAction} className="space-y-4">
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <div>
        <label
          htmlFor="email"
          className="block text-sm font-medium text-[#1c1917]"
        >
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          className={inputClass + " mt-1"}
        />
      </div>
      <div>
        <label
          htmlFor="password"
          className="block text-sm font-medium text-[#1c1917]"
        >
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className={inputClass + " mt-1"}
        />
      </div>
      {state?.error && (
        <p className="text-sm text-red-600" role="alert">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={isPending}
        className="min-h-[44px] w-full rounded-xl border border-transparent bg-[#6e1919] text-sm font-semibold text-white transition hover:bg-[#581313] disabled:opacity-60 touch-manipulation"
      >
        {isPending ? "Signing in…" : "Log in"}
      </button>
    </form>
  );
}