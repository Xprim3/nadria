import type { ReactNode } from "react";

export function AdminEmptyState({
  title,
  description,
  icon,
}: {
  title: string;
  description: string;
  icon?: ReactNode;
}) {
  return (
    <div className="rounded-card border border-dashed border-border-strong bg-surface-muted/50 px-6 py-10 text-center">
      {icon ? (
        <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-surface text-ink-muted ring-1 ring-border">
          {icon}
        </div>
      ) : null}
      <p className="font-semibold text-ink">{title}</p>
      <p className="mx-auto mt-1.5 max-w-sm text-admin-body text-ink-muted">
        {description}
      </p>
    </div>
  );
}