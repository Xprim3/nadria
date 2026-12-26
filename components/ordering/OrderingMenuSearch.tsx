"use client";

import { IconClose, IconSearch } from "@/components/ordering/ordering-icons";

const ORDERING_TOUCH = "touch-manipulation";

type OrderingMenuSearchProps = {
  value: string;
  onChange: (value: string) => void;
  /** Larger desktop styling inside the sticky menu toolbar. */
  variant?: "mobile" | "desktop";
  className?: string;
};

export function OrderingMenuSearch({
  value,
  onChange,
  variant = "mobile",
  className = "",
}: OrderingMenuSearchProps) {
  const isDesktop = variant === "desktop";

  return (
    <div className={`relative min-w-0 ${className}`}>
      <IconSearch
        className={`pointer-events-none absolute top-1/2 -translate-y-1/2 text-ink-subtle ${
          isDesktop ? "left-4 h-5 w-5 xl:left-5 xl:h-6 xl:w-6" : "left-3.5 h-4 w-4"
        }`}
      />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Menü durchsuchen..."
        className={`min-w-0 w-full rounded-full border border-border bg-surface text-ink outline-none transition-[box-shadow,border-color] placeholder:text-ink-subtle focus:border-brand-wine/35 focus:ring-2 focus:ring-brand-wine/15 motion-reduce:transition-none ${
          isDesktop
            ? "py-3 pl-11 pr-11 text-base xl:py-3.5 xl:pl-12 xl:pr-12"
            : "py-2 pl-10 pr-3 text-base sm:text-sm"
        }`}
      />
      {value.trim() ? (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Suche löschen"
          className={`${ORDERING_TOUCH} absolute top-1/2 flex -translate-y-1/2 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-wine/45 ${
            isDesktop ? "right-2 h-9 w-9 xl:right-2.5 xl:h-10 xl:w-10" : "right-2 h-8 w-8"
          }`}
        >
          <IconClose className={isDesktop ? "h-4 w-4" : "h-3.5 w-3.5"} />
        </button>
      ) : null}
    </div>
  );
}