"use client";
import { IconChevronRight } from "../icons";
import { AdminButton } from "./AdminButton";

export function AdminPagination({
  page,
  size,
  total,
  onPage,
  disabled = false,
}: {
  page: number;
  size: number;
  total: number;
  onPage: (next: number) => void;
  disabled?: boolean;
}) {
  const count = Math.ceil(total / size);
  if (count <= 1) return null;
  const first = Math.max(1, Math.min(page - 2, count - 4));
  return (
    <nav
      aria-label="Pagination"
      className="flex flex-wrap items-center justify-center gap-3 border-t border-border px-2 py-3 sm:justify-between sm:px-4"
    >
      <span aria-live="polite" className="text-sm text-ink-muted tabular-nums">
        {(page - 1) * size + 1}–{Math.min(page * size, total)} of {total}
      </span>
      <div className="flex items-center gap-1">
        <AdminButton
          aria-label="Previous page"
          disabled={disabled || page <= 1}
          onClick={() => onPage(page - 1)}
          className="min-h-11 w-9 !px-0 xl:w-auto xl:!px-3"
        >
          <IconChevronRight className="size-4 rotate-180" />
          <span className="hidden xl:inline">Previous</span>
        </AdminButton>
        {Array.from({ length: Math.min(count, 5) }, (_, i) => first + i).map(
          (n) => (
            <AdminButton
              key={n}
              aria-label={"Page " + n}
              disabled={disabled}
              aria-current={page === n ? "page" : undefined}
              variant={page === n ? "primary" : "secondary"}
              className="min-h-11 min-w-8 !px-1 sm:min-w-10"
              onClick={() => onPage(n)}
            >
              {n}
            </AdminButton>
          ),
        )}
        <AdminButton
          aria-label="Next page"
          disabled={disabled || page >= count}
          onClick={() => onPage(page + 1)}
          className="min-h-11 w-9 !px-0 xl:w-auto xl:!px-3"
        >
          <span className="hidden xl:inline">Next</span>
          <IconChevronRight className="size-4" />
        </AdminButton>
      </div>
    </nav>
  );
}
