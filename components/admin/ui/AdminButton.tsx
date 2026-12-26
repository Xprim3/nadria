import type { ButtonHTMLAttributes, ReactNode } from "react";

export type AdminButtonVariant =
  | "primary"
  | "secondary"
  | "danger"
  | "dangerSoft"
  | "ghost";

export type AdminButtonSize = "sm" | "md" | "lg";

const variantClass: Record<AdminButtonVariant, string> = {
  primary:
    "border border-transparent bg-admin-accent text-surface hover:bg-admin-accent-hover active:bg-admin-accent-deep",
  secondary:
    "border border-border-strong bg-surface text-ink hover:bg-surface-muted active:bg-surface-muted",
  danger:
    "border border-transparent bg-status-danger-solid text-surface hover:bg-status-danger-solid-hover",
  dangerSoft:
    "border border-status-danger-border bg-status-danger-bg text-status-danger-text hover:bg-status-danger-bg/80",
  ghost:
    "border border-transparent bg-transparent text-ink-secondary hover:bg-surface-muted",
};

const sizeClass: Record<AdminButtonSize, string> = {
  sm: "min-h-9 px-3 text-admin-caption sm:min-h-[36px]",
  md: "min-h-9 px-3 text-admin-body sm:min-h-[38px] sm:px-4",
  lg: "min-h-10 px-4 text-admin-body sm:min-h-[44px] sm:px-5",
};

export function adminButtonClass(
  variant: AdminButtonVariant = "secondary",
  optionsOrClassName?: { size?: AdminButtonSize; className?: string } | string,
) {
  const options =
    typeof optionsOrClassName === "string"
      ? { className: optionsOrClassName }
      : optionsOrClassName;
  const size = options?.size ?? "md";
  return [
    "inline-flex items-center justify-center gap-2 rounded-control font-semibold touch-manipulation admin-focus-ring disabled:cursor-not-allowed disabled:opacity-60",
    sizeClass[size],
    variantClass[variant],
    options?.className,
  ]
    .filter(Boolean)
    .join(" ");
}

export function AdminButton({
  variant = "secondary",
  size = "md",
  loading,
  pending,
  className,
  children,
  type = "button",
  disabled,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: AdminButtonVariant;
  size?: AdminButtonSize;
  loading?: boolean;
  pending?: boolean;
  children: ReactNode;
}) {
  const isBusy = loading || pending;
  return (
    <button
      type={type}
      className={adminButtonClass(variant, { size, className })}
      disabled={disabled || isBusy}
      aria-busy={isBusy || undefined}
      {...props}
    >
      {isBusy ? (
        <span className="inline-flex items-center gap-2">
          <span
            className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
            aria-hidden
          />
          {children}
        </span>
      ) : (
        children
      )}
    </button>
  );
}
