import type { ReactNode } from "react";

export type AdminStatItem = {
  label: string;
  value: ReactNode;
  hint?: string;
};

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
        <div key={item.label} className="bg-white px-4 py-4 sm:px-5">
          <p className="text-xs font-medium uppercase tracking-wide text-[#57534e]">
            {item.label}
          </p>
          <p className="mt-1 text-xl font-semibold tabular-nums text-[#1c1917] sm:text-2xl">
            {item.value}
          </p>
          {item.hint ? (
            <p className="mt-0.5 text-xs text-[#57534e]">{item.hint}</p>
          ) : null}
        </div>
      ))}
    </div>
  );
}