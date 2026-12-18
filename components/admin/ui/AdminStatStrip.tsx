import type { ReactNode } from "react";

export type AdminStatItem = {
  label: string;
  value: ReactNode;
  hint?: string;
  /** Span full width on the 2-column mobile grid (split stats). */
  wideOnMobile?: boolean;
  /** Hide visible heading on mobile; value rows carry their own labels (split stats). */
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
        <dt className="text-xs font-medium uppercase tracking-wide text-[#57534e]">
          {leftLabel}
        </dt>
        <dd className="text-right text-base font-semibold tabular-nums text-[#1c1917]">
          {left}
        </dd>
        <dt className="text-xs font-medium uppercase tracking-wide text-[#57534e]">
          {rightLabel}
        </dt>
        <dd className="text-right text-base font-semibold tabular-nums text-[#1c1917]">
          {right}
        </dd>
      </dl>
      <span className="hidden whitespace-nowrap text-base font-semibold tabular-nums text-[#1c1917] sm:inline lg:text-lg xl:text-2xl">
        {left}{" "}
        <span className="font-normal text-[#57534e]" aria-hidden>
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
      className={`grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-[#e7e5e4] bg-[#e7e5e4] ${desktopCols}`}
    >
      {items.map((item) => (
        <div
          key={item.label}
          className={[
            "min-w-0 bg-white px-3 sm:px-5",
            item.mobileValueOnly ? "py-2.5 sm:py-4" : "py-3.5 sm:py-4",
            item.wideOnMobile ? "col-span-2 lg:col-span-1" : "",
          ]
            .filter(Boolean)
            .join(" ")}
        >
          {item.mobileValueOnly ? (
            <p className="hidden text-xs font-medium uppercase tracking-wide text-[#57534e] sm:block">
              {item.label}
            </p>
          ) : (
            <p className="text-xs font-medium uppercase tracking-wide text-[#57534e]">
              {item.label}
            </p>
          )}
          <div
            className={[
              "text-xl font-semibold tabular-nums text-[#1c1917] sm:text-2xl",
              item.mobileValueOnly ? "mt-0 sm:mt-1" : "mt-1",
            ].join(" ")}
          >
            {item.value}
          </div>
          {item.hint ? (
            <p className="mt-1 text-xs leading-relaxed text-[#57534e]">
              {item.hint}
            </p>
          ) : null}
        </div>
      ))}
    </div>
  );
}