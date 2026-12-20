"use client";

import { useId, type InputHTMLAttributes } from "react";

export function AdminCheckbox({
  label,
  className,
  id,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  const fallbackId = useId();
  const inputId = id ?? fallbackId;
  return (
    <label
      htmlFor={inputId}
      className="flex min-h-[44px] cursor-pointer items-center gap-3 touch-manipulation"
    >
      <input
        id={inputId}
        type="checkbox"
        className={[
          "h-5 w-5 shrink-0 rounded border-border-strong text-admin-accent accent-admin-accent admin-focus-ring",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
        {...props}
      />
      <span className="text-admin-body text-ink-muted">{label}</span>
    </label>
  );
}