import type { ReactNode } from "react";
export function AdminMetric({
  active,
  icon,
  label,
  caption,
  count,
  onClick,
  warning = false,
}: {
  active?: boolean;
  icon: ReactNode;
  label: string;
  caption?: string;
  count: number | string;
  onClick?: () => void;
  warning?: boolean;
}) {
  const Container = onClick ? "button" : "div";
  return (
    <Container
      type={onClick ? "button" : undefined}
      onClick={onClick}
      aria-pressed={active}
      className={`admin-focus-ring flex min-w-0 flex-col-reverse justify-end gap-1 rounded-xl border p-2 text-left transition-colors ${onClick ? "hover:border-admin-accent" : ""} sm:flex-row sm:items-center sm:gap-3 sm:p-4 ${active ? "border-admin-accent ring-1 ring-admin-accent/20" : "border-border"} ${warning ? "bg-amber-50" : "bg-surface"}`}
    >
      <span
        className={`hidden rounded-xl p-2 xl:block ${warning ? "bg-amber-100 text-amber-900" : "bg-surface-muted text-admin-accent"}`}
      >
        {icon}
      </span>
      <span className="flex-1 text-xs font-medium sm:text-sm">
        {label}
        {caption && (
          <span className="mt-1 block text-xs font-normal text-ink-muted">
            {caption}
          </span>
        )}
      </span>
      <strong className="text-2xl tabular-nums sm:text-3xl">{count}</strong>
    </Container>
  );
}
