"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { AdminButton, type AdminButtonVariant } from "@/components/admin/ui/AdminButton";

export function AdminSubmitButton({
  children,
  pendingLabel = "Saving...",
  variant = "primary",
  className = "",
  size,
  ...props
}: {
  children: ReactNode;
  pendingLabel?: string;
  variant?: AdminButtonVariant;
  className?: string;
  size?: "sm" | "md" | "lg";
} & Pick<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "formAction" | "name" | "value" | "disabled"
>) {
  const { pending } = useFormStatus();
  return (
    <AdminButton
      type="submit"
      variant={variant}
      size={size}
      pending={pending}
      className={className}
      disabled={props.disabled}
      formAction={props.formAction}
      name={props.name}
      value={props.value}
    >
      {pending ? pendingLabel : children}
    </AdminButton>
  );
}