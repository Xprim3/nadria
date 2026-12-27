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

const DRAG_LOCK_PX = 6;
const SWIPE_COMMIT_PX = 28;
const CLICK_SUPPRESS_MS = 320;
const LOOP_COPIES = 3;
const NORMALIZE_AFTER_SMOOTH_MS = 420;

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
  startScrollLeft: number;
  startDomIndex: number;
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

function nearestDomIndexFromScroll(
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

function logicalIndex(domIndex: number, dishCount: number) {
  return ((domIndex % dishCount) + dishCount) % dishCount;
}

function preserveWindowScrollY(run: () => void) {
  const pageY = window.scrollY;
  run();
  if (window.scrollY !== pageY) {
    window.scrollTo({ top: pageY, left: 0, behavior: "instant" });
  }
}

function centerTargetScrollLeft(viewport: HTMLDivElement, slide: HTMLElement) {
  const maxLeft = Math.max(0, viewport.scrollWidth - viewport.clientWidth);
  const target =
    slide.offsetLeft - (viewport.clientWidth - slide.offsetWidth) / 2;
  return Math.min(maxLeft, Math.max(0, target));
}

function scrollSlideIntoViewportCenter(
  viewport: HTMLDivElement,
  slide: HTMLElement,
  behavior: ScrollBehavior,
) {
  const motion = prefersReducedMotion() ? "auto" : behavior;
  const targetLeft = centerTargetScrollLeft(viewport, slide);
  const prevSnap = viewport.style.scrollSnapType;
  viewport.style.scrollSnapType = "none";

  const applyScroll = () => {
    if (motion === "smooth") {
      viewport.scrollTo({ left: targetLeft, behavior: "smooth" });
    } else {
      viewport.scrollLeft = targetLeft;
    }
  };

  preserveWindowScrollY(applyScroll);

  const restoreSnap = () => {
    viewport.style.scrollSnapType = prevSnap;
  };
  if (motion === "smooth") {
    if ("onscrollend" in viewport) {
      viewport.addEventListener("scrollend", restoreSnap, { once: true });
    } else {
      window.setTimeout(restoreSnap, NORMALIZE_AFTER_SMOOTH_MS);
    }
  } else {
    restoreSnap();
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
  const slideRefs = useRef<Array<HTMLDivElement | null>>([]);
  const isDraggingRef = useRef(false);
  const dragRef = useRef<DragState | null>(null);
  const suppressClickUntilRef = useRef(0);
  const normalizeTimerRef = useRef(0);
  const scrollIdleTimerRef = useRef(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPointerDragging, setIsPointerDragging] = useState(false);

  const dishCount = dishes.length;
  const isLooping = dishCount > 1;
  const loopSlides = useMemo(
    () =>
      isLooping
        ? Array.from({ length: LOOP_COPIES }, () => dishes).flat()
        : dishes,
    [dishes, isLooping],
  );
  const loopCount = loopSlides.length;
  const middleStart = dishCount;

  const jumpToDomIndex = useCallback(
    (domIndex: number) => {
      const el = viewportRef.current;
      const slide = slideRefs.current[domIndex];
      if (!el || !slide) return;
      scrollSlideIntoViewportCenter(el, slide, "auto");
      setActiveIndex(logicalIndex(domIndex, dishCount));
    },
    [dishCount],
  );

  const normalizeInfiniteScroll = useCallback(() => {
    if (!isLooping) return;
    const el = viewportRef.current;
    if (!el || isDraggingRef.current) return;
    const domIndex = nearestDomIndexFromScroll(el, slideRefs.current);
    setActiveIndex(logicalIndex(domIndex, dishCount));
    if (domIndex < dishCount) {
      jumpToDomIndex(domIndex + dishCount);
    } else if (domIndex >= dishCount * 2) {
      jumpToDomIndex(domIndex - dishCount);
    }
  }, [dishCount, isLooping, jumpToDomIndex]);

  const scheduleNormalize = useCallback(
    (delayMs = 0) => {
      window.clearTimeout(normalizeTimerRef.current);
      normalizeTimerRef.current = window.setTimeout(() => {
        normalizeInfiniteScroll();
      }, delayMs);
    },
    [normalizeInfiniteScroll],
  );

  const snapToDomIndex = useCallback(
    (domIndex: number, behavior: ScrollBehavior = "smooth") => {
      const el = viewportRef.current;
      if (!el || loopCount === 0) return;
      let bounded = domIndex;
      if (isLooping) {
        if (bounded >= loopCount) bounded = middleStart;
        else if (bounded < 0) bounded = middleStart + dishCount - 1;
      } else {
        bounded = Math.max(0, Math.min(bounded, loopCount - 1));
      }
      const slide = slideRefs.current[bounded];
      if (!slide) return;

      setActiveIndex(logicalIndex(bounded, dishCount));
      const motion = prefersReducedMotion() ? "auto" : behavior;
      scrollSlideIntoViewportCenter(el, slide, motion);
      if (isLooping) {
        scheduleNormalize(motion === "smooth" ? NORMALIZE_AFTER_SMOOTH_MS : 0);
      }
    },
    [dishCount, isLooping, loopCount, scheduleNormalize],
  );

  const snapToLogicalIndex = useCallback(
    (index: number, behavior: ScrollBehavior = "smooth") => {
      if (!isLooping) {
        snapToDomIndex(index, behavior);
        return;
      }
      const logical = ((index % dishCount) + dishCount) % dishCount;
      snapToDomIndex(middleStart + logical, behavior);
    },
    [dishCount, isLooping, middleStart, snapToDomIndex],
  );

  const handlePhotoActivate = useCallback(
    (clickedDomIndex: number) => {
      if (!isLooping) return;
      if (performance.now() < suppressClickUntilRef.current) return;
      const el = viewportRef.current;
      if (!el) return;
      const centerDom = nearestDomIndexFromScroll(el, slideRefs.current);
      if (clickedDomIndex === centerDom) {
        const nextDom =
          centerDom + 1 < loopCount ? centerDom + 1 : middleStart;
        snapToDomIndex(nextDom, "smooth");
      } else {
        snapToDomIndex(clickedDomIndex, "smooth");
      }
    },
    [isLooping, snapToDomIndex],
  );

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const onScroll = () => {
      if (isDraggingRef.current) return;
      const domIndex = nearestDomIndexFromScroll(el, slideRefs.current);
      setActiveIndex(logicalIndex(domIndex, dishCount));

      if (!isLooping) return;
      window.clearTimeout(scrollIdleTimerRef.current);
      scrollIdleTimerRef.current = window.setTimeout(() => {
        normalizeInfiniteScroll();
      }, 140);
    };

    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      el.removeEventListener("scroll", onScroll);
      window.clearTimeout(scrollIdleTimerRef.current);
    };
  }, [dishCount, isLooping, normalizeInfiniteScroll]);

  useLayoutEffect(() => {
    if (slideRefs.current.length !== loopCount) {
      slideRefs.current = Array.from({ length: loopCount }, () => null);
    }
    const centerInitial = () => {
      preserveWindowScrollY(() => {
        if (isLooping) jumpToDomIndex(middleStart);
        else jumpToDomIndex(0);
      });
    };
    centerInitial();
    const frame = requestAnimationFrame(centerInitial);
    return () => cancelAnimationFrame(frame);
  }, [dishCount, isLooping, loopCount, middleStart, jumpToDomIndex]);

  useEffect(() => {
    const onResize = () => snapToLogicalIndex(activeIndex, "auto");
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [activeIndex, snapToLogicalIndex]);

  useEffect(
    () => () => {
      window.clearTimeout(normalizeTimerRef.current);
      window.clearTimeout(scrollIdleTimerRef.current);
    },
    [],
  );

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    const el = viewportRef.current;
    if (!el || event.button !== 0) return;
    if (event.pointerType === "touch") return;
    if (dragRef.current) return;
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startScrollLeft: el.scrollLeft,
      startDomIndex: nearestDomIndexFromScroll(el, slideRefs.current),
      didDrag: false,
    };
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const el = viewportRef.current;
    const drag = dragRef.current;
    if (!el || !drag || drag.pointerId !== event.pointerId) return;

    const delta = event.clientX - drag.startX;
    if (!drag.didDrag && Math.abs(delta) < DRAG_LOCK_PX) return;

    if (!drag.didDrag) {
      drag.didDrag = true;
      isDraggingRef.current = true;
      setIsPointerDragging(true);
      setViewportDragMode(el, true);
      el.setPointerCapture(event.pointerId);
    }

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
    const scrollDelta = el.scrollLeft - drag.startScrollLeft;

    let target = nearestDomIndexFromScroll(el, slideRefs.current);
    if (didDrag && scrollDelta >= SWIPE_COMMIT_PX) {
      const nextDom = drag.startDomIndex + 1;
      target =
        isLooping && nextDom >= loopCount ? middleStart : nextDom;
    } else if (didDrag && scrollDelta <= -SWIPE_COMMIT_PX) {
      const prevDom = drag.startDomIndex - 1;
      target =
        isLooping && prevDom < 0
          ? middleStart + dishCount - 1
          : prevDom;
    }

    if (didDrag) {
      suppressClickUntilRef.current = performance.now() + CLICK_SUPPRESS_MS;
    }

    dragRef.current = null;
    isDraggingRef.current = false;
    setIsPointerDragging(false);

    snapToDomIndex(target, didDrag ? "smooth" : "auto");

    const restoreSnapMode = () => setViewportDragMode(el, false);
    if (!didDrag) {
      restoreSnapMode();
    } else if ("onscrollend" in el) {
      el.addEventListener("scrollend", restoreSnapMode, { once: true });
      window.setTimeout(restoreSnapMode, NORMALIZE_AFTER_SMOOTH_MS + 60);
    } else {
      window.setTimeout(restoreSnapMode, NORMALIZE_AFTER_SMOOTH_MS + 60);
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const el = viewportRef.current;
    if (!el) return;
    const centerDom = nearestDomIndexFromScroll(el, slideRefs.current);
    if (event.key === "ArrowRight") {
      event.preventDefault();
      snapToDomIndex(centerDom + 1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      snapToDomIndex(centerDom - 1);
    } else if (event.key === "Home") {
      event.preventDefault();
      snapToLogicalIndex(0);
    } else if (event.key === "End") {
      event.preventDefault();
      snapToLogicalIndex(dishCount - 1);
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
          "flex w-full max-w-full touch-pan-x gap-4 overflow-x-auto overscroll-x-contain py-[clamp(12px,2vw,28px)] sm:gap-5",
          "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
          isPointerDragging
            ? "snap-none scroll-auto cursor-grabbing"
            : "snap-x snap-mandatory scroll-smooth cursor-grab",
          "motion-reduce:scroll-auto",
          "select-none focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-luxury-bronze",
        )}
      >
        {!isLooping ? (
          <div
            className="w-[max(1rem,calc(50%-min(280px,44vw)))] shrink-0"
            aria-hidden
          />
        ) : null}
        {loopSlides.map((dish, domIndex) => {
          const logical = logicalIndex(domIndex, dishCount);
          return (
            <div
              key={`dish-loop-${domIndex}`}
              ref={(node) => {
                slideRefs.current[domIndex] = node;
              }}
              data-dish-slide
              data-dish-logical={logical}
              className={cn(
                "w-[min(560px,88vw)] shrink-0 snap-center snap-always",
                isPointerDragging ? "snap-none" : "",
              )}
              aria-hidden={
                isClient && logical !== activeIndex ? true : undefined
              }
            >
              <GalleryDishCard
                dish={dish}
                unoptimizedImages={unoptimizedImages}
                priority={domIndex === (isLooping ? middleStart : 0)}
                onPhotoActivate={
                  isLooping ? () => handlePhotoActivate(domIndex) : undefined
                }
              />
            </div>
          );
        })}
        {!isLooping ? (
          <div
            className="w-[max(1rem,calc(50%-min(280px,44vw)))] shrink-0"
            aria-hidden
          />
        ) : null}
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
              onClick={() => snapToLogicalIndex(index)}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}