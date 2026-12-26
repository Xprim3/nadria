import type { ReactNode } from "react";

export type AdminTableColumn<T> = {
  id: string;
  header: string;
  cell: (row: T) => ReactNode;
  headerClassName?: string;
  cellClassName?: string;
  /** Shown as label in stacked mobile layout */
  mobileLabel?: string;
  /** Full width row on mobile stack (e.g. primary title) */
  mobileFullWidth?: boolean;
  /** Align numbers to the end on desktop */
  numeric?: boolean;
};

export function AdminTable<T>({
  columns,
  rows,
  getRowKey,
  caption,
  emptyState,
  embedded = false,
}: {
  columns: AdminTableColumn<T>[];
  rows: T[];
  getRowKey: (row: T) => string;
  caption?: string;
  emptyState?: ReactNode;
  /** Flat divided rows on mobile when nested inside AdminSection */
  embedded?: boolean;
}) {
  if (rows.length === 0 && emptyState) {
    return <>{emptyState}</>;
  }

  return (
    <>
      <div className="hidden md:block">
        <table className="w-full min-w-0 border-collapse text-admin-body">
          {caption ? (
            <caption className="sr-only">
              {caption}
            </caption>
          ) : null}
          <thead>
            <tr className="border-b border-border bg-surface-subtle/80 text-left text-admin-caption font-semibold uppercase tracking-wide text-ink-muted">
              {columns.map((col) => (
                <th
                  key={col.id}
                  scope="col"
                  className={[
                    "sticky top-0 px-3 py-3 first:ps-0 last:pe-0",
                    col.numeric ? "text-end admin-tabular" : "",
                    col.headerClassName,
                  ]
                    .filter(Boolean)
                    .join(" ")}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((row) => (
              <tr
                key={getRowKey(row)}
                className="transition-colors hover:bg-surface-subtle/50"
              >
                {columns.map((col) => (
                  <td
                    key={col.id}
                    className={[
                      "px-3 py-3 align-top first:ps-0 last:pe-0",
                      col.numeric ? "text-end admin-tabular" : "",
                      col.cellClassName,
                    ]
                      .filter(Boolean)
                      .join(" ")}
                  >
                    {col.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul
        className={
          embedded
            ? "divide-y divide-border md:hidden"
            : "space-y-3 md:hidden"
        }
      >
        {rows.map((row) => (
          <li
            key={getRowKey(row)}
            className={
              embedded
                ? "py-3 first:pt-0 last:pb-0"
                : "rounded-card border border-border bg-surface px-4 py-3"
            }
          >
            <dl className="space-y-2">
              {columns.map((col) => {
                const content = col.cell(row);
                if (content == null || content === false) return null;
                if (col.mobileFullWidth) {
                  return (
                    <div key={col.id} className="border-b border-border pb-2">
                      {content}
                    </div>
                  );
                }
                const label = col.mobileLabel ?? col.header;
                return (
                  <div
                    key={col.id}
                    className="grid grid-cols-[minmax(0,7rem)_1fr] gap-x-3 gap-y-0.5"
                  >
                    <dt className="text-admin-caption font-medium uppercase tracking-wide text-ink-muted">
                      {label}
                    </dt>
                    <dd className="min-w-0 text-admin-body text-ink">{content}</dd>
                  </div>
                );
              })}
            </dl>
          </li>
        ))}
      </ul>
    </>
  );
}