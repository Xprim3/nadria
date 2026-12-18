"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { useFormStatus } from "react-dom";

export function SubmitButton({
  children,
  pendingLabel = "Saving…",
  variant = "primary",
  className = "",
  ...props
}: {
  children: ReactNode;
  pendingLabel?: string;
  variant?: "primary" | "secondary" | "danger";
  className?: string;
} & Pick<ButtonHTMLAttributes<HTMLButtonElement>, "formAction" | "name" | "value">) {
  const { pending } = useFormStatus();
  const styles = {
    primary:
      "border border-transparent bg-[#6e1919] text-white hover:bg-[#581313] active:bg-[#4e1010]",
    secondary:
      "border border-stone-300 bg-white text-stone-900 hover:bg-stone-50",
    danger: "border border-transparent bg-[#9f1239] text-white hover:bg-[#881337]",
  };

  return (
    <button
      type="submit"
      disabled={pending}
      className={`inline-flex min-h-[44px] items-center justify-center rounded-xl px-4 text-sm font-semibold touch-manipulation transition disabled:cursor-not-allowed disabled:opacity-60 sm:min-h-[38px] ${styles[variant]} ${className}`}
      {...props}
    >
      {pending ? pendingLabel : children}
    </button>
  );
}
