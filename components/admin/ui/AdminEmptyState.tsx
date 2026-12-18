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
    <div className="rounded-2xl border border-dashed border-stone-300 bg-stone-50/50 px-6 py-10 text-center">
      {icon ? (
        <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#57534e] ring-1 ring-[#e7e5e4]">
          {icon}
        </div>
      ) : null}
      <p className="font-semibold text-[#1c1917]">{title}</p>
      <p className="mx-auto mt-1.5 max-w-sm text-sm text-[#57534e]">
        {description}
      </p>
    </div>
  );
}