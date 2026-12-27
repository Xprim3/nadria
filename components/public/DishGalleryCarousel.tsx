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
/** Commit a swipe from finger travel, not scrollLeft (more reliable on touch). */
const SWIPE_COMMIT_PX = 24;
const CLICK_SUPPRESS_MS = 320;
const LOOP_COPIES = 3;
const SLIDE_DURATION_MS = 340;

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
  startY: number;
  lastX: number;
  startScrollLeft: number;
  startDomIndex: number;
  didDrag: boolean;
  vertical: boolean;
};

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

function centerTargetScrollLeft(viewport: HTMLDivElement, slide: HTMLElement) {
  const maxLeft = Math.max(0, viewport.scrollWidth - viewport.clientWidth);
  const target =
    slide.offsetLeft - (viewport.clientWidth - slide.offsetWidth) / 2;
  return Math.min(maxLeft, Math.max(0, target));
}

// Horizontal-only: never use scrollIntoView — it also scrolls the page vertically.
function setHorizontalScroll(viewport: HTMLDivElement, left: number) {
  viewport.scrollTo({ left, top: 0, behavior: "instant" });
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
  const animationRef = useRef<number | null>(null);
  const targetRef = useRef<number | null>(null);
  const scrollIdleTimerRef = useRef(0);
  const interactedRef = useRef(false);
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

  const cancelAnimation = useCallback(() => {
    if (animationRef.current !== null) {
      cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    }
  }, []);

  const restoreSnapping = useCallback(() => {
    const el = viewportRef.current;
    if (!el) return;
    el.style.scrollSnapType = "";
    el.style.scrollBehavior = "";
  }, []);

  const disableSnapping = useCallback(() => {
    const el = viewportRef.current;
    if (!el) return;
    el.style.scrollSnapType = "none";
    el.style.scrollBehavior = "auto";
  }, []);

  const normalizeInfiniteScroll = useCallback(() => {
    if (!isLooping) return;
    const el = viewportRef.current;
    if (!el || isDraggingRef.current || animationRef.current !== null) return;
    const domIndex = nearestDomIndexFromScroll(el, slideRefs.current);
    setActiveIndex(logicalIndex(domIndex, dishCount));
    let normalized = domIndex;
    if (domIndex < dishCount) normalized = domIndex + dishCount;
    else if (domIndex >= dishCount * 2) normalized = domIndex - dishCount;
    if (normalized === domIndex) return;

    const from = slideRefs.current[domIndex];
    const to = slideRefs.current[normalized];
    if (!from || !to) return;
    // Preserve any offset so an equivalent loop copy appears in the same place.
    const offset =
      centerTargetScrollLeft(el, to) - centerTargetScrollLeft(el, from);
    setHorizontalScroll(el, el.scrollLeft + offset);
    const drag = dragRef.current;
    if (drag) {
      drag.startDomIndex += normalized - domIndex;
      drag.startScrollLeft += offset;
    }
  }, [dishCount, isLooping]);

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

      cancelAnimation();
      window.clearTimeout(scrollIdleTimerRef.current);
      setActiveIndex(logicalIndex(bounded, dishCount));
      targetRef.current = bounded;
      disableSnapping();

      const from = el.scrollLeft;
      const to = centerTargetScrollLeft(el, slide);

      const finish = () => {
        animationRef.current = null;
        const currentSlide = slideRefs.current[bounded];
        if (currentSlide) {
          setHorizontalScroll(el, centerTargetScrollLeft(el, currentSlide));
        }
        normalizeInfiniteScroll();
        targetRef.current = null;
        restoreSnapping();
      };

      if (
        behavior !== "smooth" ||
        prefersReducedMotion() ||
        Math.abs(to - from) < 1
      ) {
        finish();
        return;
      }

      const startedAt = performance.now();
      const distance = Math.abs(to - from);
      const duration =
        distance > el.clientWidth
          ? Math.min(600, SLIDE_DURATION_MS + 120)
          : SLIDE_DURATION_MS;
      const step = (now: number) => {
        const progress = Math.min(1, Math.max(0, (now - startedAt) / duration));
        const eased =
          progress < 0.5
            ? 4 * progress * progress * progress
            : 1 - Math.pow(-2 * progress + 2, 3) / 2;
        setHorizontalScroll(el, from + (to - from) * eased);
        if (progress < 1) {
          animationRef.current = requestAnimationFrame(step);
        } else {
          finish();
        }
      };
      animationRef.current = requestAnimationFrame(step);
    },
    [
      cancelAnimation,
      disableSnapping,
      dishCount,
      isLooping,
      loopCount,
      middleStart,
      normalizeInfiniteScroll,
      restoreSnapping,
    ],
  );

  const currentDomIndex = useCallback(() => {
    if (targetRef.current !== null) return targetRef.current;
    const el = viewportRef.current;
    return el ? nearestDomIndexFromScroll(el, slideRefs.current) : 0;
  }, []);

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
      const centerDom = currentDomIndex();
      if (clickedDomIndex === centerDom) {
        snapToDomIndex(centerDom + 1, "smooth");
      } else {
        snapToDomIndex(clickedDomIndex, "smooth");
      }
    },
    [currentDomIndex, isLooping, snapToDomIndex],
  );

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const onScroll = () => {
      if (isDraggingRef.current || animationRef.current !== null) return;
      const domIndex = nearestDomIndexFromScroll(el, slideRefs.current);
      setActiveIndex(logicalIndex(domIndex, dishCount));

      if (!isLooping) return;
      window.clearTimeout(scrollIdleTimerRef.current);
      scrollIdleTimerRef.current = window.setTimeout(() => {
        if (dragRef.current) return;
        normalizeInfiniteScroll();
      }, 140);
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
      window.clearTimeout(scrollIdleTimerRef.current);
    };
  }, [dishCount, isLooping, normalizeInfiniteScroll]);

  useLayoutEffect(() => {
    if (slideRefs.current.length !== loopCount) {
      slideRefs.current = Array.from({ length: loopCount }, () => null);
    }
    interactedRef.current = false;
    const centerInitial = () => {
      if (interactedRef.current) return;
      snapToDomIndex(isLooping ? middleStart : 0, "auto");
    };
    centerInitial();
    const frame = requestAnimationFrame(centerInitial);
    return () => cancelAnimationFrame(frame);
  }, [isLooping, loopCount, middleStart, snapToDomIndex]);

  useEffect(() => {
    let width = window.innerWidth;
    const onResize = () => {
      // Mobile browsers resize vertically when the address bar shows or hides.
      if (window.innerWidth === width) return;
      width = window.innerWidth;
      const el = viewportRef.current;
      if (!el || isDraggingRef.current) return;
      snapToDomIndex(currentDomIndex(), "auto");
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [currentDomIndex, snapToDomIndex]);

  useEffect(
    () => () => {
      cancelAnimation();
      window.clearTimeout(scrollIdleTimerRef.current);
    },
    [cancelAnimation],
  );

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    const el = viewportRef.current;
    if (!el || event.button !== 0) return;
    if (dragRef.current) return;
    interactedRef.current = true;
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      startScrollLeft: el.scrollLeft,
      startDomIndex: currentDomIndex(),
      didDrag: false,
      vertical: false,
    };
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const el = viewportRef.current;
    const drag = dragRef.current;
    if (!el || !drag || drag.pointerId !== event.pointerId) return;
    if (drag.vertical) return;

    drag.lastX = event.clientX;
    const delta = event.clientX - drag.startX;
    const deltaY = event.clientY - drag.startY;
    if (!drag.didDrag) {
      if (Math.abs(delta) < DRAG_LOCK_PX && Math.abs(deltaY) < DRAG_LOCK_PX) {
        return;
      }
      if (Math.abs(deltaY) > Math.abs(delta)) {
        drag.vertical = true;
        return;
      }
      cancelAnimation();
      drag.startScrollLeft = el.scrollLeft;
      drag.didDrag = true;
      isDraggingRef.current = true;
      setIsPointerDragging(true);
      disableSnapping();
      el.setPointerCapture(event.pointerId);
    }

    // Own horizontal scrolling; touch-action:pan-y keeps the page vertical.
    if (event.cancelable) event.preventDefault();
    setHorizontalScroll(el, drag.startScrollLeft - delta);
  };

  const finishDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const el = viewportRef.current;
    const drag = dragRef.current;
    if (!el || !drag || drag.pointerId !== event.pointerId) return;

    if (el.hasPointerCapture(event.pointerId)) {
      el.releasePointerCapture(event.pointerId);
    }

    const didDrag = drag.didDrag;
    const endX =
      event.type === "pointerup" ? event.clientX : drag.lastX;
    const pointerDelta = endX - drag.startX;
    dragRef.current = null;
    isDraggingRef.current = false;
    setIsPointerDragging(false);

    if (!didDrag) {
      // Taps are handled by the photo button; vertical gestures scroll the page.
      if (animationRef.current === null && targetRef.current !== null) {
        snapToDomIndex(targetRef.current, "smooth");
      }
      return;
    }

    let target = nearestDomIndexFromScroll(el, slideRefs.current);
    if (pointerDelta <= -SWIPE_COMMIT_PX) {
      target = drag.startDomIndex + 1;
    } else if (pointerDelta >= SWIPE_COMMIT_PX) {
      target = drag.startDomIndex - 1;
    } else {
      target = drag.startDomIndex;
    }

    suppressClickUntilRef.current = performance.now() + CLICK_SUPPRESS_MS;
    snapToDomIndex(target, "smooth");
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const el = viewportRef.current;
    if (!el) return;
    const centerDom = currentDomIndex();
    switch (event.key) {
      case "ArrowRight":
        event.preventDefault();
        snapToDomIndex(centerDom + 1);
        break;
      case "ArrowLeft":
        event.preventDefault();
        snapToDomIndex(centerDom - 1);
        break;
      case "Home":
        event.preventDefault();
        snapToLogicalIndex(0);
        break;
      case "End":
        event.preventDefault();
        snapToLogicalIndex(dishCount - 1);
        break;
      default:
        return;
    }
    interactedRef.current = true;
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
        onClickCapture={(event) => {
          if (performance.now() < suppressClickUntilRef.current) {
            event.preventDefault();
            event.stopPropagation();
          }
        }}
        onDragStart={(event) => event.preventDefault()}
        className={cn(
          // pan-y: page keeps vertical scroll; we own horizontal finger swipes.
          "flex w-full max-w-full touch-pan-y gap-4 overflow-x-auto overscroll-x-contain py-[clamp(12px,2vw,28px)] sm:gap-5",
          "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
          isPointerDragging
            ? "snap-none scroll-auto cursor-grabbing"
            : "snap-x snap-mandatory cursor-grab",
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
              onClick={() => {
                interactedRef.current = true;
                snapToLogicalIndex(index);
              }}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
