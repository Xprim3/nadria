"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MutableRefObject,
  type RefObject,
} from "react";
import {
  IconChevronLeft,
  IconChevronRight,
} from "@/components/ordering/ordering-icons";

const ORDERING_TOUCH = "touch-manipulation";

const CHEVRON_BTN = [
  "h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-ink-secondary shadow-sm",
  "lg:border-border lg:bg-background lg:shadow-none lg:hover:border-border-strong lg:hover:bg-surface-subtle",
  "transition-colors hover:border-border-strong hover:bg-surface-muted",
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-wine/45 motion-reduce:transition-none",
  "xl:h-11 xl:w-11",
  ORDERING_TOUCH,
].join(" ");

type OrderingCategoryScrollerProps = {
  scrollRef: RefObject<HTMLDivElement | null>;
  buttonRefs: MutableRefObject<Record<string, HTMLButtonElement | null>>;
  categories: { id: string; name: string }[];
  activeCategoryId: string;
  onSelectCategory: (id: string) => void;
};

export function OrderingCategoryScroller({
  scrollRef,
  buttonRefs,
  categories,
  activeCategoryId,
  onSelectCategory,
}: OrderingCategoryScrollerProps) {
  const [hints, setHints] = useState({ left: false, right: false });
  const hintsRafRef = useRef<number | null>(null);

  const refreshHints = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    const left = el.scrollLeft > 6;
    const right = max - el.scrollLeft > 6;
    setHints((prev) => {
      if (prev.left === left && prev.right === right) return prev;
      return { left, right };
    });
  }, [scrollRef]);

  const scheduleRefreshHints = useCallback(() => {
    if (hintsRafRef.current !== null) return;
    hintsRafRef.current = requestAnimationFrame(() => {
      hintsRafRef.current = null;
      refreshHints();
    });
  }, [refreshHints]);

  useEffect(() => {
    refreshHints();
    const el = scrollRef.current;
    if (!el) return;

    el.addEventListener("scroll", scheduleRefreshHints, { passive: true });
    const ro = new ResizeObserver(scheduleRefreshHints);
    ro.observe(el);
    window.addEventListener("resize", scheduleRefreshHints);
    return () => {
      el.removeEventListener("scroll", scheduleRefreshHints);
      ro.disconnect();
      window.removeEventListener("resize", scheduleRefreshHints);
      if (hintsRafRef.current !== null) {
        cancelAnimationFrame(hintsRafRef.current);
      }
    };
  }, [categories, refreshHints, scheduleRefreshHints, scrollRef]);

  const scrollBy = (direction: -1 | 1) => {
    const el = scrollRef.current;
    if (!el) return;
    const delta = Math.max(180, Math.floor(el.clientWidth * 0.55)) * direction;
    el.scrollBy({ left: delta, behavior: "smooth" });
  };

  return (
    <div className="ordering-category-nav relative flex min-w-0 items-center gap-1 lg:gap-2">
      <button
        type="button"
        className={`${CHEVRON_BTN} ${hints.left ? "hidden lg:inline-flex" : "hidden"}`}
        aria-label="Kategorien nach links scrollen"
        onClick={() => scrollBy(-1)}
      >
        <IconChevronLeft className="h-5 w-5" />
      </button>
      <div
        className={`ordering-category-nav-fades relative min-w-0 flex-1 ${
          hints.left ? "ordering-category-nav-fade-left" : ""
        } ${hints.right ? "ordering-category-nav-fade-right" : ""}`}
      >
        <div
          ref={scrollRef}
          className="ordering-category-scroll flex min-w-0 items-center gap-2 py-2 lg:gap-2.5 lg:py-2.5 xl:gap-3"
        >
          {categories.map((cat) => (
            <button
              key={cat.id}
              ref={(el) => {
                buttonRefs.current[cat.id] = el;
              }}
              type="button"
              onClick={() => onSelectCategory(cat.id)}
              className={`${ORDERING_TOUCH} shrink-0 rounded-full px-3 py-2 text-sm font-medium leading-none transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-wine/45 lg:px-4 lg:py-2.5 xl:px-5 xl:py-3 xl:text-base ${
                activeCategoryId === cat.id
                  ? "border border-transparent bg-brand-wine text-brand-gold-soft shadow-sm"
                  : "border border-border bg-surface text-ink-secondary hover:border-border-strong"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>
      <button
        type="button"
        className={`${CHEVRON_BTN} ${hints.right ? "hidden lg:inline-flex" : "hidden"}`}
        aria-label="Kategorien nach rechts scrollen"
        onClick={() => scrollBy(1)}
      >
        <IconChevronRight className="h-5 w-5" />
      </button>
    </div>
  );
}