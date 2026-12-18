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
        "overflow-hidden rounded-2xl border border-[#e7e5e4] bg-white",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {title || description || actions ? (
        <div className="flex flex-col gap-3 border-b border-[#e7e5e4] px-4 py-4 sm:flex-row sm:items-start sm:justify-between sm:px-5">
          <div className="min-w-0">
            {title ? (
              <h2 className="text-base font-semibold text-[#1c1917]">{title}</h2>
            ) : null}
            {description ? (
              <p className="mt-1 text-sm text-[#57534e]">{description}</p>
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
      className={["divide-y divide-[#e7e5e4] -mx-4 sm:-mx-5", className]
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
    <div className="border-l-4 border-[#6e1919]/30 bg-[#fdf2f2] px-3 py-2 text-sm text-[#57534e]">
      {children}
    </div>
  );
}