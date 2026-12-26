import type { ReactNode } from "react";

export function AdminPageHeader({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-start sm:justify-between sm:pb-5">
      <div className="min-w-0">
        <h1 className="font-serif text-admin-display font-semibold tracking-tight text-ink">
          {title}
        </h1>
        {description ? (
          <p className="mt-2 text-admin-body leading-relaxed text-ink-muted">
            {description}
          </p>
        ) : null}
      </div>
      {children ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
          {children}
        </div>
      ) : null}
    </header>
  );
}
