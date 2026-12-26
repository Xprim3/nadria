import type { ReactNode } from "react";

export type AdminStatItem = {
  label: string;
  value: ReactNode;
  hint?: string;
  wideOnMobile?: boolean;
  mobileValueOnly?: boolean;
};

export function AdminStatSplitValue({
  left,
  right,
  leftLabel,
  rightLabel,
}: {
  left: string;
  right: string;
  leftLabel: string;
  rightLabel: string;
}) {
  return (
    <>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 sm:hidden">
        <dt className="text-admin-caption font-medium uppercase tracking-wide text-ink-muted">
          {leftLabel}
        </dt>
        <dd className="text-end text-admin-body font-semibold text-ink admin-tabular">
          {left}
        </dd>
        <dt className="text-admin-caption font-medium uppercase tracking-wide text-ink-muted">
          {rightLabel}
        </dt>
        <dd className="text-end text-admin-body font-semibold text-ink admin-tabular">
          {right}
        </dd>
      </dl>
      <span className="hidden whitespace-nowrap text-admin-body font-semibold text-ink admin-tabular sm:inline lg:text-lg xl:text-2xl">
        {left}{" "}
        <span className="font-normal text-ink-muted" aria-hidden>
          /
        </span>{" "}
        {right}
      </span>
    </>
  );
}

export function AdminStatStrip({ items }: { items: AdminStatItem[] }) {
  const desktopCols =
    items.length >= 4
      ? "lg:grid-cols-4"
      : items.length === 3
        ? "lg:grid-cols-3"
        : "lg:grid-cols-2";

  return (
    <div
      className={`grid grid-cols-2 gap-px overflow-hidden rounded-card border border-border bg-border ${desktopCols}`}
    >
      {items.map((item) => (
        <div
          key={item.label}
          className={[
            "min-w-0 bg-surface px-3 sm:px-5",
            item.mobileValueOnly ? "py-2.5 sm:py-4" : "py-3.5 sm:py-4",
            item.wideOnMobile ? "col-span-2 lg:col-span-1" : "",
          ]
            .filter(Boolean)
            .join(" ")}
        >
          {item.mobileValueOnly ? (
            <p className="hidden text-admin-caption font-medium uppercase tracking-wide text-ink-muted sm:block">
              {item.label}
            </p>
          ) : (
            <p className="text-admin-caption font-medium uppercase tracking-wide text-ink-muted">
              {item.label}
            </p>
          )}
          <div
            className={[
              "text-xl font-semibold text-ink admin-tabular sm:text-2xl",
              item.mobileValueOnly ? "mt-0 sm:mt-1" : "mt-1",
            ].join(" ")}
          >
            {item.value}
          </div>
          {item.hint ? (
            <p className="mt-1 text-admin-caption leading-relaxed text-ink-muted">
              {item.hint}
            </p>
          ) : null}
        </div>
      ))}
    </div>
  );
}