import type { ReactNode } from "react";

export function AdminSection({
  title,
  description,
  actions,
  children,
  className,
}: {
  title?: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={[
        "overflow-hidden rounded-card border border-border bg-surface",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {title || description || actions ? (
        <div className="flex flex-col gap-3 border-b border-border px-4 py-4 sm:flex-row sm:items-start sm:justify-between sm:px-5">
          <div className="min-w-0">
            {title ? (
              <h2 className="text-admin-title font-semibold text-ink">{title}</h2>
            ) : null}
            {description ? (
              <p className="mt-1 text-admin-body text-ink-muted">{description}</p>
            ) : null}
          </div>
          {actions ? <div className="shrink-0">{actions}</div> : null}
        </div>
      ) : null}
      <div className="px-4 py-4 sm:px-5 sm:py-5">{children}</div>
    </section>
  );
}

export function AdminDividedList({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <ul
      className={["divide-y divide-border -mx-4 sm:-mx-5", className]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </ul>
  );
}

export function AdminDividedListItem({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <li className={["px-4 py-4 sm:px-5", className].filter(Boolean).join(" ")}>
      {children}
    </li>
  );
}

export function AdminNoteBlock({ children }: { children: ReactNode }) {
  return (
    <div className="border-s-4 border-admin-accent/30 bg-admin-accent-soft px-3 py-2 text-admin-body text-ink-muted">
      {children}
    </div>
  );
}