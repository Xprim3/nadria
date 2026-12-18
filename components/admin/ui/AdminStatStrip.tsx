import type { ReactNode } from "react";

export type AdminStatItem = {
  label: string;
  value: ReactNode;
  hint?: string;
  /** Span full width on the 2-column mobile grid (split stats). */
  wideOnMobile?: boolean;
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
      <span className="flex flex-col gap-1.5 sm:hidden">
        <span className="flex items-baseline justify-between gap-3 text-base font-semibold tabular-nums text-[#1c1917]">
          <span className="text-xs font-medium uppercase tracking-wide text-[#57534e]">
            {leftLabel}
          </span>
          {left}
        </span>
        <span className="flex items-baseline justify-between gap-3 text-base font-semibold tabular-nums text-[#1c1917]">
          <span className="text-xs font-medium uppercase tracking-wide text-[#57534e]">
            {rightLabel}
          </span>
          {right}
        </span>
      </span>
      <span className="hidden text-lg font-semibold tabular-nums text-[#1c1917] sm:inline sm:text-2xl">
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
            "min-w-0 bg-white px-3 py-3.5 sm:px-5 sm:py-4",
            item.wideOnMobile ? "col-span-2 lg:col-span-1" : "",
          ]
            .filter(Boolean)
            .join(" ")}
        >
          <p className="text-xs font-medium uppercase tracking-wide text-[#57534e]">
            {item.label}
          </p>
          <div className="mt-1 text-xl font-semibold tabular-nums text-[#1c1917] sm:text-2xl">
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