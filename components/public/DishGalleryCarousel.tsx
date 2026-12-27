"use client";

import { GalleryDishCard } from "@/components/public/GalleryDishCard";
import { cn } from "@/lib/cn";
import type { ShowcaseDish } from "@/lib/public/homepage-showcase";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { KeyboardEvent, PointerEvent as ReactPointerEvent } from "react";

function prefersReducedMotion() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function itemsPerPageForWidth(width: number): number {
  if (width >= 1280) return 2;
  return 1;
}

function chunkPages<T>(items: T[], pageSize: number): T[][] {
  if (pageSize <= 0) return [items];
  const pages: T[][] = [];
  for (let i = 0; i < items.length; i += pageSize) {
    pages.push(items.slice(i, i + pageSize));
  }
  return pages.length > 0 ? pages : [[]];
}

function useIsClient() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

type DragState = {
  pointerId: number;
  startX: number;
  startScrollLeft: number;
  didDrag: boolean;
};

function setViewportDragMode(el: HTMLDivElement, dragging: boolean) {
  if (dragging) {
    el.style.scrollSnapType = "none";
    el.style.scrollBehavior = "auto";
  } else {
    el.style.scrollSnapType = "";
    el.style.scrollBehavior = "";
  }
}

export function DishGalleryCarousel({
  dishes,
  unoptimizedImages = false,
}: {
  dishes: ShowcaseDish[];
  unoptimizedImages?: boolean;
}) {
  const isClient = useIsClient();
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const isDraggingRef = useRef(false);
  const [itemsPerPage, setItemsPerPage] = useState(1);
  const dragRef = useRef<DragState | null>(null);
  const [activePage, setActivePage] = useState(0);
  const [isPointerDragging, setIsPointerDragging] = useState(false);

  useLayoutEffect(() => {
    const measure = () => {
      const viewportWidth = viewportRef.current?.clientWidth ?? 0;
      const width = viewportWidth > 0 ? viewportWidth : window.innerWidth;
      setItemsPerPage(itemsPerPageForWidth(width));
    };
    measure();
    requestAnimationFrame(measure);

    window.addEventListener("resize", measure);
    const el = viewportRef.current;
    const observer =
      el && typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(measure)
        : null;
    if (el && observer) observer.observe(el);

    return () => {
      window.removeEventListener("resize", measure);
      observer?.disconnect();
    };
  }, []);

  const pages = useMemo(
    () => chunkPages(dishes, itemsPerPage),
    [dishes, itemsPerPage],
  );

  const pageCount = pages.length;

  const snapToPage = useCallback(
    (index: number, behavior: ScrollBehavior = "smooth") => {
      const el = viewportRef.current;
      if (!el) return;
      const clamped = Math.max(0, Math.min(index, pageCount - 1));
      const motion = prefersReducedMotion() ? "auto" : behavior;
      el.scrollTo({ left: clamped * el.clientWidth, behavior: motion });
      setActivePage(clamped);
    },
    [pageCount],
  );

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const onScroll = () => {
      if (isDraggingRef.current) return;
      const width = el.clientWidth;
      if (width <= 0) return;
      const next = Math.round(el.scrollLeft / width);
      setActivePage(Math.max(0, Math.min(next, pageCount - 1)));
    };

    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [pageCount]);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el || el.clientWidth <= 0) return;
    const page = Math.round(el.scrollLeft / el.clientWidth);
    snapToPage(page, "auto");
  }, [itemsPerPage, pageCount, snapToPage]);

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    const el = viewportRef.current;
    if (!el || event.button !== 0) return;
    if (dragRef.current) return;
    event.preventDefault();
    isDraggingRef.current = true;
    setIsPointerDragging(true);
    setViewportDragMode(el, true);
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startScrollLeft: el.scrollLeft,
      didDrag: false,
    };
    el.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const el = viewportRef.current;
    const drag = dragRef.current;
    if (!el || !drag || drag.pointerId !== event.pointerId) return;

    const delta = event.clientX - drag.startX;
    if (Math.abs(delta) > 4) drag.didDrag = true;
    el.scrollLeft = drag.startScrollLeft - delta;
  };

  const finishDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const el = viewportRef.current;
    const drag = dragRef.current;
    if (!el || !drag || drag.pointerId !== event.pointerId) return;

    if (el.hasPointerCapture(event.pointerId)) {
      el.releasePointerCapture(event.pointerId);
    }
    dragRef.current = null;
    isDraggingRef.current = false;
    setIsPointerDragging(false);
    setViewportDragMode(el, false);

    const width = el.clientWidth;
    if (width <= 0) return;
    const page = Math.round(el.scrollLeft / width);
    snapToPage(page, drag.didDrag ? "smooth" : "auto");
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      snapToPage(activePage + 1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      snapToPage(activePage - 1);
    } else if (event.key === "Home") {
      event.preventDefault();
      snapToPage(0);
    } else if (event.key === "End") {
      event.preventDefault();
      snapToPage(pageCount - 1);
    }
  };

  const dualDesktop = itemsPerPage >= 2;

  return (
    <div className="relative">
      <div
        ref={viewportRef}
        role="region"
        aria-roledescription="Karussell"
        aria-label="Teller-Karussell"
        tabIndex={0}
        onKeyDown={onKeyDown}
        onPointerDownCapture={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onDragStart={(event) => event.preventDefault()}
        className={cn(
          "flex w-full max-w-full touch-pan-x overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
          isPointerDragging
            ? "snap-none scroll-auto cursor-grabbing"
            : "snap-x snap-mandatory scroll-smooth cursor-grab",
          "motion-reduce:scroll-auto",
          "select-none focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-luxury-bronze",
          "[&_img]:pointer-events-none [&_img]:[-webkit-user-drag:none]",
        )}
      >
        {pages.map((pageDishes, pageIndex) => {
          const isDualPage = dualDesktop && pageDishes.length >= 2;
          return (
            <div
              key={`page-${pageIndex}`}
              data-dish-page
              className={cn(
                "w-full shrink-0 items-stretch py-[clamp(12px,2vw,28px)]",
                isPointerDragging ? "snap-none" : "snap-start snap-always",
                isDualPage
                  ? "grid grid-cols-1 gap-5 px-[max(16px,calc((100vw-100%)/2))] sm:px-6 lg:mx-auto lg:w-full lg:max-w-[1180px] lg:grid-cols-2 lg:gap-6 lg:px-10"
                  : "flex justify-center gap-4 px-[max(16px,calc((100vw-100%)/2))] sm:gap-5 sm:px-6 lg:px-10",
              )}
              aria-hidden={isClient && pageIndex !== activePage ? true : undefined}
            >
              {pageDishes.map((dish, cardIndex) => (
                <div
                  key={dish.title}
                  className={cn(
                    "min-w-0 w-full",
                    isDualPage ? "" : "mx-auto max-w-[min(560px,92vw)]",
                  )}
                >
                  <GalleryDishCard
                    dish={dish}
                    unoptimizedImages={unoptimizedImages}
                    priority={pageIndex === 0 && cardIndex === 0}
                  />
                </div>
              ))}
            </div>
          );
        })}
      </div>
      {pageCount > 1 ? (
        <div
          className="mt-4 flex justify-center gap-2"
          role="tablist"
          aria-label="Teller-Seiten"
        >
          {pages.map((_, index) => (
            <button
              key={`dot-${index}`}
              type="button"
              role="tab"
              aria-selected={activePage === index}
              aria-label={`Seite ${index + 1} von ${pageCount}`}
              className={cn(
                "h-2.5 w-2.5 rounded-full border border-luxury-gold/35 transition-colors",
                activePage === index
                  ? "bg-luxury-gold"
                  : "bg-transparent hover:bg-luxury-gold/35",
              )}
              onClick={() => snapToPage(index)}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}