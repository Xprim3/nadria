import type { ReactNode } from "react";

export type AdminBadgeVariant =
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "neutral"
  | "brand";

const variantClass: Record<AdminBadgeVariant, string> = {
  success: "bg-status-success-bg text-status-success-text ring-1 ring-status-success-border/60",
  warning: "bg-status-warning-bg text-status-warning-text ring-1 ring-status-warning-border/60",
  danger: "bg-status-danger-bg text-status-danger-text ring-1 ring-status-danger-border/60",
  info: "bg-status-info-bg text-status-info-text ring-1 ring-status-info-border/60",
  neutral: "bg-status-neutral-bg text-status-neutral-text ring-1 ring-status-neutral-border",
  brand: "bg-admin-accent-soft text-admin-accent ring-1 ring-admin-accent/20",
};

export function AdminBadge({
  variant,
  children,
  className,
}: {
  variant: AdminBadgeVariant;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={[
        "inline-flex shrink-0 items-center rounded-pill px-2.5 py-0.5 text-admin-caption font-semibold admin-tabular",
        variantClass[variant],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </span>
  );
}