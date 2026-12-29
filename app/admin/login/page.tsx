import { LoginForm } from "@/components/admin/LoginForm";
import { Suspense } from "react";

export const metadata = {
  title: "Admin Login",
  robots: { index: false, follow: false },
};

function LoginFormFallback() {
  return (
    <div
      className="h-40 animate-pulse rounded-control bg-surface-muted"
      aria-hidden
    />
  );
}

export default function AdminLoginPage() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center">
          <p className="text-admin-caption font-semibold uppercase tracking-wide text-ink-muted">
            Pizzeria Adria
          </p>
          <h1 className="font-serif mt-2 text-2xl font-semibold tracking-tight text-ink">
            Admin sign in
          </h1>
          <p className="mt-2 text-admin-body text-ink-muted">
            Staff access to orders, menu, and storefront settings.
          </p>
        </div>
        <div className="rounded-card border border-border bg-surface p-6">
          <Suspense fallback={<LoginFormFallback />}>
            <LoginForm />
          </Suspense>
        </div>
      </div>
    </div>
  );
}