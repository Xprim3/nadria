import type { ReactNode } from "react";

export function AdminInsetDividers({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={["-mx-4 divide-y divide-border sm:-mx-5", className]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </div>
  );
}

export function AdminExpandableRow({
  summary,
  meta,
  children,
  defaultOpen,
  className,
}: {
  summary: ReactNode;
  meta?: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
  className?: string;
}) {
  return (
    <details
      open={defaultOpen}
      className={[
        "group px-4 sm:px-5 [&_summary::-webkit-details-marker]:hidden",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-3 py-3 touch-manipulation admin-focus-ring">
        <div className="min-w-0 flex-1">{summary}</div>
        <div className="flex shrink-0 items-center gap-2">
          {meta}
          <span className="text-admin-caption font-semibold uppercase tracking-wide text-admin-accent group-open:hidden">
            Edit
          </span>
        </div>
      </summary>
      <div className="border-t border-border pb-5 pt-4">{children}</div>
    </details>
  );
}

export const adminFormGrid = "grid grid-cols-1 gap-4 sm:grid-cols-2";
export const adminFormGridWide =
  "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3";
export const adminFormActions =
  "flex flex-wrap gap-2 [&_button]:touch-manipulation";