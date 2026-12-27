"use client";

import { GalleryDishCard } from "@/components/public/GalleryDishCard";
import { cn } from "@/lib/cn";
import type { ShowcaseDish } from "@/lib/public/homepage-showcase";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { KeyboardEvent, PointerEvent as ReactPointerEvent } from "react";

const DRAG_LOCK_PX = 6;
/** Commit a swipe from finger travel, not scrollLeft (more reliable on touch). */
const SWIPE_COMMIT_PX = 24;
const CLICK_SUPPRESS_MS = 320;
const SNAP_REENABLE_MS = 380;

function prefersReducedMotion() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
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
  lastX: number;
  startScrollLeft: number;
  startIndex: number;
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

function nearestIndexFromScroll(
  viewport: HTMLDivElement,
  slides: Array<HTMLDivElement | null>,
) {
  const center = viewport.scrollLeft + viewport.clientWidth / 2;
  let best = 0;
  let bestDist = Number.POSITIVE_INFINITY;
  slides.forEach((slide, index) => {
    if (!slide) return;
    const slideCenter = slide.offsetLeft + slide.offsetWidth / 2;
    const dist = Math.abs(slideCenter - center);
    if (dist < bestDist) {
      bestDist = dist;
      best = index;
    }
  });
  return best;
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
  const slideRefs = useRef<Array<HTMLDivElement | null>>([]);
  const isDraggingRef = useRef(false);
  const dragRef = useRef<DragState | null>(null);
  const suppressClickUntilRef = useRef(0);
  const snapReenableTimerRef = useRef<number | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPointerDragging, setIsPointerDragging] = useState(false);

  const dishCount = dishes.length;

  const clearSnapReenableTimer = useCallback(() => {
    if (snapReenableTimerRef.current != null) {
      window.clearTimeout(snapReenableTimerRef.current);
      snapReenableTimerRef.current = null;
    }
  }, []);

  const reenableSnapAfterScroll = useCallback(
    (el: HTMLDivElement, delayMs: number) => {
      clearSnapReenableTimer();
      const finish = () => {
        if (isDraggingRef.current) return;
        setViewportDragMode(el, false);
        setIsPointerDragging(false);
      };
      const onScrollEnd = () => {
        el.removeEventListener("scrollend", onScrollEnd);
        finish();
      };
      if (delayMs > 0 && "onscrollend" in el) {
        el.addEventListener("scrollend", onScrollEnd, { once: true });
      }
      snapReenableTimerRef.current = window.setTimeout(() => {
        el.removeEventListener("scrollend", onScrollEnd);
        finish();
        snapReenableTimerRef.current = null;
      }, delayMs);
    },
    [clearSnapReenableTimer],
  );

  const snapToIndex = useCallback(
    (index: number, behavior: ScrollBehavior = "smooth") => {
      const el = viewportRef.current;
      if (!el || dishCount === 0) return;
      const clamped = Math.max(0, Math.min(index, dishCount - 1));
      const slide = slideRefs.current[clamped];
      if (!slide) return;

      setActiveIndex(clamped);
      const motion = prefersReducedMotion() ? "auto" : behavior;
      // Horizontal-only: never use scrollIntoView — it also scrolls the page
      // vertically to the gallery on mount / snap / resize.
      const slideCenter = slide.offsetLeft + slide.offsetWidth / 2;
      const left = Math.max(0, slideCenter - el.clientWidth / 2);
      setViewportDragMode(el, true);
      el.scrollTo({
        left,
        top: 0,
        behavior: motion === "smooth" ? "smooth" : "instant",
      });
      reenableSnapAfterScroll(el, motion === "smooth" ? SNAP_REENABLE_MS : 0);
    },
    [dishCount, reenableSnapAfterScroll],
  );

  const advanceOne = useCallback(() => {
    if (dishCount < 2) return;
    if (performance.now() < suppressClickUntilRef.current) return;
    const el = viewportRef.current;
    if (!el) return;
    const current = nearestIndexFromScroll(el, slideRefs.current);
    snapToIndex((current + 1) % dishCount);
  }, [dishCount, snapToIndex]);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const onScroll = () => {
      if (isDraggingRef.current) return;
      const next = nearestIndexFromScroll(el, slideRefs.current);
      setActiveIndex(next);
    };

    // Non-passive: while we own the swipe, block the browser from scrolling the page.
    const onTouchMove = (event: TouchEvent) => {
      if (!isDraggingRef.current) return;
      if (event.cancelable) event.preventDefault();
    };

    el.addEventListener("scroll", onScroll, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    return () => {
      el.removeEventListener("scroll", onScroll);
      el.removeEventListener("touchmove", onTouchMove);
    };
  }, [dishCount]);

  useLayoutEffect(() => {
    snapToIndex(0, "auto");
  }, [dishCount, snapToIndex]);

  useEffect(() => {
    const onResize = () => snapToIndex(activeIndex, "auto");
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [activeIndex, snapToIndex]);

  useEffect(() => () => clearSnapReenableTimer(), [clearSnapReenableTimer]);

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    const el = viewportRef.current;
    if (!el || event.button !== 0) return;
    if (dragRef.current) return;
    clearSnapReenableTimer();
    // Stop CSS smooth-scroll from fighting the first finger pixels.
    setViewportDragMode(el, true);
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      lastX: event.clientX,
      startScrollLeft: el.scrollLeft,
      startIndex: nearestIndexFromScroll(el, slideRefs.current),
      didDrag: false,
    };
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const el = viewportRef.current;
    const drag = dragRef.current;
    if (!el || !drag || drag.pointerId !== event.pointerId) return;

    drag.lastX = event.clientX;
    const delta = event.clientX - drag.startX;
    if (!drag.didDrag && Math.abs(delta) < DRAG_LOCK_PX) return;

    if (!drag.didDrag) {
      drag.didDrag = true;
      isDraggingRef.current = true;
      setIsPointerDragging(true);
      setViewportDragMode(el, true);
      el.setPointerCapture(event.pointerId);
    }

    // Own horizontal scrolling; touch-action:pan-y keeps the page vertical.
    if (event.cancelable) event.preventDefault();
    el.scrollLeft = drag.startScrollLeft - delta;
  };

  const finishDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const el = viewportRef.current;
    const drag = dragRef.current;
    if (!el || !drag || drag.pointerId !== event.pointerId) return;

    if (el.hasPointerCapture(event.pointerId)) {
      el.releasePointerCapture(event.pointerId);
    }

    const didDrag = drag.didDrag;
    const pointerDelta = drag.lastX - drag.startX;
    dragRef.current = null;
    isDraggingRef.current = false;

    let target = nearestIndexFromScroll(el, slideRefs.current);
    if (didDrag && pointerDelta <= -SWIPE_COMMIT_PX) {
      target = Math.min(drag.startIndex + 1, dishCount - 1);
    } else if (didDrag && pointerDelta >= SWIPE_COMMIT_PX) {
      target = Math.max(drag.startIndex - 1, 0);
    }

    if (didDrag) {
      suppressClickUntilRef.current = performance.now() + CLICK_SUPPRESS_MS;
    }

    // Keep snap off while we settle onto the target slide.
    setIsPointerDragging(true);
    setViewportDragMode(el, true);
    snapToIndex(target, didDrag ? "smooth" : "auto");
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      snapToIndex(activeIndex + 1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      snapToIndex(activeIndex - 1);
    } else if (event.key === "Home") {
      event.preventDefault();
      snapToIndex(0);
    } else if (event.key === "End") {
      event.preventDefault();
      snapToIndex(dishCount - 1);
    }
  };

  if (dishCount === 0) return null;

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
        onPointerMoveCapture={onPointerMove}
        onPointerUpCapture={finishDrag}
        onPointerCancelCapture={finishDrag}
        onDragStart={(event) => event.preventDefault()}
        className={cn(
          // pan-y: page keeps vertical scroll; we own horizontal finger swipes.
          "flex w-full max-w-full touch-pan-y gap-4 overflow-x-auto py-[clamp(12px,2vw,28px)] sm:gap-5",
          "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
          isPointerDragging
            ? "snap-none scroll-auto cursor-grabbing"
            : "snap-x snap-mandatory scroll-smooth cursor-grab",
          "motion-reduce:scroll-auto",
          "select-none focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-luxury-bronze",
        )}
      >
        <div
          className="w-[max(1rem,calc(50%-min(280px,44vw)))] shrink-0"
          aria-hidden
        />
        {dishes.map((dish, index) => (
          <div
            key={`${dish.title}-${index}`}
            ref={(node) => {
              slideRefs.current[index] = node;
            }}
            data-dish-slide
            className={cn(
              "w-[min(560px,88vw)] shrink-0 snap-center snap-always",
              isPointerDragging ? "snap-none" : "",
            )}
            aria-hidden={isClient && index !== activeIndex ? true : undefined}
          >
            <GalleryDishCard
              dish={dish}
              unoptimizedImages={unoptimizedImages}
              priority={index === 0}
              onPhotoActivate={dishCount > 1 ? advanceOne : undefined}
            />
          </div>
        ))}
        <div
          className="w-[max(1rem,calc(50%-min(280px,44vw)))] shrink-0"
          aria-hidden
        />
      </div>
      {dishCount > 1 ? (
        <div
          className="mt-4 flex justify-center gap-2"
          role="tablist"
          aria-label="Teller"
        >
          {dishes.map((dish, index) => (
            <button
              key={`dot-${dish.title}-${index}`}
              type="button"
              role="tab"
              aria-selected={activeIndex === index}
              aria-label={`${dish.title}, ${index + 1} von ${dishCount}`}
              className={cn(
                "h-2.5 w-2.5 rounded-full border border-luxury-gold/35 transition-colors",
                activeIndex === index
                  ? "bg-luxury-gold"
                  : "bg-transparent hover:bg-luxury-gold/35",
              )}
              onClick={() => snapToIndex(index)}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
