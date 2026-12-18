import { LoginForm } from "@/components/admin/LoginForm";
import { Suspense } from "react";

export const metadata = {
  title: "Admin Login",
  robots: { index: false, follow: false },
};

function LoginFormFallback() {
  return (
    <div
      className="h-40 animate-pulse rounded-xl bg-stone-100"
      aria-hidden
    />
  );
}

export default function AdminLoginPage() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center bg-[#f8f7f5] px-4 py-12">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#57534e]">
            Pizzeria Adria
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#1c1917]">
            Admin sign in
          </h1>
          <p className="mt-2 text-sm text-[#57534e]">
            Staff access to orders, menu, and storefront settings.
          </p>
        </div>
        <div className="rounded-2xl border border-[#e7e5e4] bg-white p-6">
          <Suspense fallback={<LoginFormFallback />}>
            <LoginForm />
          </Suspense>
        </div>
      </div>
    </div>
  );
}