"use client";

import Image from "@/components/AppImage";
import {
  promoDismissSignature,
  type PublicPromoPoster,
} from "@/lib/promo";
import { isSafeHttpsUrlForRender } from "@/lib/validate-https-url";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

const DISMISS_MS = 2 * 60 * 60 * 1000;
const STORAGE_KEY = "adriade-promo-modal-dismiss";
const PROMO_EASE = "cubic-bezier(.16,.76,.26,1)";
const FALLBACK_DIMENSIONS = { w: 720, h: 960 };
const SWIPE_AXIS_LOCK_PX = 10;
const SWIPE_COMMIT_PX = 44;
const SWIPE_VELOCITY_PX_MS = 0.45;
const SWIPE_TRANSITION_MS = 400;
const OPEN_ANIMATION_MS = 440;
const CLOSE_ANIMATION_MS = 280;

const BACKDROP_CLOSE_SUPPRESS_MS = 280;
const CLOSE_ICON_TAP_MOVE_PX = 12;

type SwipeAxis = "horizontal" | "vertical" | null;

type SwipeGesture = {
  pointerId: number;
  startX: number;
  startY: number;
  startTime: number;
  lastX: number;
  lastTime: number;
  axis: SwipeAxis;
  active: boolean;
  captured: boolean;
};

type DismissState = {
  at: number;
  signature: string;
};

type ImageDimensions = { w: number; h: number };

function readDismiss(): DismissState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      at?: unknown;
      signature?: unknown;
      path?: unknown;
    };
    if (typeof parsed?.at !== "number") return null;
    if (typeof parsed.signature === "string") {
      return { at: parsed.at, signature: parsed.signature };
    }
    if (typeof parsed.path === "string") {
      return { at: parsed.at, signature: parsed.path };
    }
    return null;
  } catch {
    return null;
  }
}

function writeDismiss(signature: string) {
  const payload = { at: Date.now(), signature, path: signature };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
}

function shouldShow(signature: string) {
  const dismiss = readDismiss();
  if (!dismiss) return true;
  if (dismiss.signature !== signature) return true;
  return Date.now() - dismiss.at >= DISMISS_MS;
}

function useIsClient() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

function readPromoMaxBounds(): ImageDimensions {
  const height = window.innerHeight;
  return {
    w: Math.min(670, window.innerWidth * 0.87, height * 0.96),
    h: Math.max(100, Math.min(height * 0.74, height - 144)),
  };
}

function usePromoMaxBounds(active: boolean) {
  const [bounds, setBounds] = useState<ImageDimensions>({
    w: 360,
    h: 560,
  });

  useEffect(() => {
    if (!active) return;
    const update = () => {
      const next = readPromoMaxBounds();
      setBounds((current) =>
        current.w === next.w && current.h === next.h ? current : next,
      );
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [active]);

  return bounds;
}

function fitPromoFrame(
  natural: ImageDimensions,
  maxBounds: ImageDimensions,
): ImageDimensions {
  const scale = Math.min(
    maxBounds.w / natural.w,
    maxBounds.h / natural.h,
    1,
  );
  return {
    w: Math.max(1, Math.round(natural.w * scale)),
    h: Math.max(1, Math.round(natural.h * scale)),
  };
}

function posterDimensions(
  poster: PublicPromoPoster,
  dimensionsById: Record<string, ImageDimensions>,
): ImageDimensions {
  return dimensionsById[poster.id] ?? FALLBACK_DIMENSIONS;
}

function posterFrame(
  poster: PublicPromoPoster,
  dimensionsById: Record<string, ImageDimensions>,
  maxBounds: ImageDimensions,
): ImageDimensions {
  return fitPromoFrame(posterDimensions(poster, dimensionsById), maxBounds);
}

function prefersReducedMotion() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

const CARD_SHELL_CLASS =
  "promo-poster-card rounded-2xl ring-1 ring-inset ring-luxury-gold/80 shadow-2xl";
const PROMO_ARROW_CLASS =
  "promo-poster-arrow relative z-20 h-11 w-11 touch-manipulation items-center justify-center rounded-full border border-luxury-gold/50 bg-stone-950/92 text-luxury-gold shadow-[0_10px_36px_rgba(0,0,0,0.55)] transition-[background-color,border-color,color,transform] duration-200 hover:border-luxury-gold hover:bg-stone-900 hover:text-[#fff7eb] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-100";
const CARD_MEDIA_CLASS = "overflow-hidden rounded-2xl";

function PosterImage({
  src,
  frame,
  onNaturalDimensions,
  priority = true,
}: {
  src: string;
  frame: ImageDimensions;
  onNaturalDimensions?: (dimensions: ImageDimensions) => void;
  priority?: boolean;
}) {
  return (
    <div
      className="relative"
      style={{ width: frame.w, height: frame.h }}
    >
      <Image
        src={src}
        alt="Aktuelle Aktion"
        fill
        draggable={false}
        className="object-contain object-center"
        sizes="(min-width: 1024px) 672px, 92vw"
        onLoad={(event) => {
          const img = event.currentTarget;
          const w = img.naturalWidth;
          const h = img.naturalHeight;
          if (w > 0 && h > 0) {
            onNaturalDimensions?.({ w, h });
          }
        }}
        {...(priority ? { priority: true } : { loading: "lazy" as const })}
      />
    </div>
  );
}

function PromoCard({
  poster,
  frame,
  posterIndex,
  onNaturalDimensions,
  onLinkClick,
}: {
  poster: PublicPromoPoster;
  frame: ImageDimensions;
  posterIndex: number;
  onNaturalDimensions: (dimensions: ImageDimensions) => void;
  onLinkClick: (event: React.MouseEvent<HTMLAnchorElement>) => void;
}) {
  const image = (
    <PosterImage
      src={poster.imageUrl}
      frame={frame}
      priority={posterIndex === 0}
      onNaturalDimensions={onNaturalDimensions}
    />
  );

  const shellStyle = { width: frame.w, height: frame.h };

  if (isSafeHttpsUrlForRender(poster.linkUrl)) {
    return (
      <a
        href={poster.linkUrl!}
        target="_blank"
        rel="noopener noreferrer"
        className={`block shrink-0 ${CARD_SHELL_CLASS}`}
        style={shellStyle}
        onClick={onLinkClick}
      >
        <div className={`h-full w-full ${CARD_MEDIA_CLASS}`}>{image}</div>
      </a>
    );
  }

  return (
    <div
      className={`shrink-0 ${CARD_SHELL_CLASS}`}
      style={shellStyle}
    >
      <div className={`h-full w-full ${CARD_MEDIA_CLASS}`}>{image}</div>
    </div>
  );
}

export function PromoModal({ posters }: { posters: PublicPromoPoster[] }) {
  const titleId = useId();
  const scrollerId = useId();
  const signature = promoDismissSignature(posters);
  const trackViewportRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const swipeRef = useRef({ moved: false });
  const gestureRef = useRef<SwipeGesture | null>(null);
  const indexRef = useRef(0);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const suppressBackdropUntilRef = useRef(0);
  const isClosingRef = useRef(false);
  const closeFallbackTimerRef = useRef<number | null>(null);
  const closeIconTapRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
  } | null>(null);
  const closeFromPointerUpRef = useRef(false);
  const [dragOffsetPx, setDragOffsetPx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const mounted = useIsClient();
  const [open, setOpen] = useState(false);
  const [visible, setVisible] = useState(false);
  const [index, setIndex] = useState(0);
  const [indexSignature, setIndexSignature] = useState(signature);
  const [dimensionsById, setDimensionsById] = useState<
    Record<string, ImageDimensions>
  >({});
  const multiple = posters.length >= 2;
  const firstReady = Boolean(posters[0] && dimensionsById[posters[0].id]);
  const maxBounds = usePromoMaxBounds(mounted && open);

  if (signature !== indexSignature) {
    setIndexSignature(signature);
    setIndex(0);
    setDragOffsetPx(0);
  }

  const rememberDimensions = useCallback(
    (posterId: string, dimensions: ImageDimensions) => {
      setDimensionsById((current) => {
        const existing = current[posterId];
        if (
          existing &&
          existing.w === dimensions.w &&
          existing.h === dimensions.h
        ) {
          return current;
        }
        return { ...current, [posterId]: dimensions };
      });
    },
    [],
  );

  const layout = useMemo(() => {
    const frames = posters.map((poster) =>
      posterFrame(poster, dimensionsById, maxBounds),
    );
    const trackMinHeight =
      frames.length > 0 ? Math.max(...frames.map((frame) => frame.h)) : 1;
    // Keep the slide stride stable while adjacent images load.
    return { frames, trackMinHeight, columnWidth: maxBounds.w };
  }, [posters, dimensionsById, maxBounds]);

  const goTo = useCallback(
    (next: number) => {
      const count = posters.length;
      if (count < 2) return;
      const wrapped = ((next % count) + count) % count;
      setDragOffsetPx(0);
      setIndex(wrapped);
    },
    [posters.length],
  );

  useEffect(() => {
    indexRef.current = index;
  }, [index]);

  useEffect(() => {
    if (!mounted || posters.length === 0) return;
    if (!shouldShow(signature)) return;

    const openTimer = window.setTimeout(() => {
      // Do not interrupt a visitor who already navigated away from the hero.
      if (window.scrollY > 80 || document.querySelector('[aria-modal="true"]:not([aria-hidden="true"])')) return;
      setIndex(0);
      setDragOffsetPx(0);
      setOpen(true);
    }, 1400);

    return () => window.clearTimeout(openTimer);
  }, [mounted, posters.length, signature]);

  useEffect(() => {
    if (!open) return;

    // Wait for the real aspect ratio so the opening slide never resizes.
    const show = () => {
      if (!isClosingRef.current) setVisible(true);
    };
    if (!firstReady) {
      const fallback = window.setTimeout(show, 1500);
      return () => window.clearTimeout(fallback);
    }
    const frame = requestAnimationFrame(show);
    return () => cancelAnimationFrame(frame);
  }, [open, firstReady]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  const cancelActiveGesture = useCallback(() => {
    const gesture = gestureRef.current;
    const track = trackViewportRef.current;
    if (gesture && track?.hasPointerCapture(gesture.pointerId)) {
      try {
        track.releasePointerCapture(gesture.pointerId);
      } catch {
        /* pointer may already be released */
      }
    }
    gestureRef.current = null;
    setDragging(false);
    setDragOffsetPx(0);
    swipeRef.current.moved = false;
  }, []);

  const finishCloseUnmount = useCallback(() => {
    if (!isClosingRef.current) return;
    if (closeFallbackTimerRef.current) {
      window.clearTimeout(closeFallbackTimerRef.current);
      closeFallbackTimerRef.current = null;
    }
    isClosingRef.current = false;
    setOpen(false);
    const previous = restoreFocusRef.current;
    restoreFocusRef.current = null;
    if (previous && document.contains(previous)) {
      previous.focus({ preventScroll: true });
    }
  }, []);

  const beginClose = useCallback(() => {
    if (!open) return;
    if (isClosingRef.current) {
      finishCloseUnmount();
      return;
    }
    cancelActiveGesture();
    isClosingRef.current = true;
    setVisible(false);
    writeDismiss(signature);

    if (prefersReducedMotion()) {
      finishCloseUnmount();
      return;
    }

    closeFallbackTimerRef.current = window.setTimeout(
      finishCloseUnmount,
      CLOSE_ANIMATION_MS + 80,
    );

    const panel = panelRef.current;
    if (!panel) return;

    const onTransitionEnd = (event: TransitionEvent) => {
      if (event.target !== panel) return;
      if (event.propertyName !== "transform") {
        return;
      }
      panel.removeEventListener("transitionend", onTransitionEnd);
      finishCloseUnmount();
    };
    panel.addEventListener("transitionend", onTransitionEnd);
  }, [cancelActiveGesture, finishCloseUnmount, open, signature]);

  useEffect(() => {
    if (!open) return;

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        beginClose();
        return;
      }
      if (posters.length < 2) return;
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      const delta = event.key === "ArrowRight" ? 1 : -1;
      goTo(index + delta);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, beginClose, posters.length, index, goTo]);

  useEffect(() => {
    if (!open || !visible) return;
    restoreFocusRef.current = document.activeElement as HTMLElement | null;
    closeButtonRef.current?.focus({ preventScroll: true });
  }, [open, visible]);

  useEffect(
    () => () => {
      if (closeFallbackTimerRef.current) {
        window.clearTimeout(closeFallbackTimerRef.current);
      }
    },
    [],
  );

  function onBackdropClose() {
    if (performance.now() < suppressBackdropUntilRef.current) return;
    beginClose();
  }

  function onCloseIconPointerDown(event: React.PointerEvent<HTMLButtonElement>) {
    if (event.button !== 0) return;
    cancelActiveGesture();
    closeIconTapRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
    };
    closeFromPointerUpRef.current = false;
  }

  function onCloseIconPointerUp(event: React.PointerEvent<HTMLButtonElement>) {
    const tap = closeIconTapRef.current;
    if (!tap || tap.pointerId !== event.pointerId) return;
    closeIconTapRef.current = null;
    if (event.button !== 0) return;

    const dx = event.clientX - tap.startX;
    const dy = event.clientY - tap.startY;
    if (dx * dx + dy * dy > CLOSE_ICON_TAP_MOVE_PX * CLOSE_ICON_TAP_MOVE_PX) {
      return;
    }

    closeFromPointerUpRef.current = true;
    beginClose();
  }

  function onCloseIconPointerCancel(
    event: React.PointerEvent<HTMLButtonElement>,
  ) {
    const tap = closeIconTapRef.current;
    if (!tap || tap.pointerId !== event.pointerId) return;
    closeIconTapRef.current = null;
  }

  function onCloseIconClick(event: React.MouseEvent<HTMLButtonElement>) {
    if (closeFromPointerUpRef.current) {
      closeFromPointerUpRef.current = false;
      event.preventDefault();
      return;
    }
    beginClose();
  }

  function onCloseIconKeyDown(event: React.KeyboardEvent<HTMLButtonElement>) {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    beginClose();
  }

  function onPosterLinkClick(event: React.MouseEvent<HTMLAnchorElement>) {
    if (swipeRef.current.moved) {
      event.preventDefault();
      event.stopPropagation();
      swipeRef.current.moved = false;
      return;
    }
    beginClose();
  }

  function onTrackPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    if (!multiple) return;
    const now = performance.now();
    gestureRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startTime: now,
      lastX: event.clientX,
      lastTime: now,
      axis: null,
      active: true,
      captured: false,
    };
    swipeRef.current.moved = false;
    setDragging(true);
  }

  function onTrackPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const gesture = gestureRef.current;
    if (!gesture?.active || gesture.pointerId !== event.pointerId) return;

    const dx = event.clientX - gesture.startX;
    const dy = event.clientY - gesture.startY;
    if (gesture.axis === null) {
      if (
        Math.abs(dx) < SWIPE_AXIS_LOCK_PX &&
        Math.abs(dy) < SWIPE_AXIS_LOCK_PX
      ) {
        return;
      }
      gesture.axis =
        Math.abs(dy) > Math.abs(dx) ? "vertical" : "horizontal";
    }
    if (gesture.axis === "vertical") {
      return;
    }

    if (!gesture.captured) {
      gesture.captured = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }

    event.preventDefault();
    gesture.lastX = event.clientX;
    gesture.lastTime = performance.now();
    if (Math.abs(dx) > SWIPE_AXIS_LOCK_PX) {
      swipeRef.current.moved = true;
    }

    const maxIndex = posters.length - 1;
    const current = indexRef.current;
    let offset = dx;
    if (current === 0 && offset > 0) offset *= 0.3;
    if (current === maxIndex && offset < 0) offset *= 0.3;
    setDragOffsetPx(offset);
  }

  function finishTrackGesture(event: React.PointerEvent<HTMLDivElement>) {
    const gesture = gestureRef.current;
    if (!gesture?.active || gesture.pointerId !== event.pointerId) return;

    gesture.active = false;
    gestureRef.current = null;
    setDragging(false);

    if (
      gesture.captured &&
      event.currentTarget.hasPointerCapture(event.pointerId)
    ) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    if (gesture.axis !== "horizontal") {
      setDragOffsetPx(0);
      window.setTimeout(() => {
        swipeRef.current.moved = false;
      }, 400);
      return;
    }

    const dx = event.clientX - gesture.startX;
    const dt = Math.max(1, performance.now() - gesture.startTime);
    const velocity = dx / dt;
    const current = indexRef.current;
    const maxIndex = posters.length - 1;

    let next = current;
    const passedDistance = Math.abs(dx) >= SWIPE_COMMIT_PX;
    const passedVelocity = Math.abs(velocity) >= SWIPE_VELOCITY_PX_MS;
    if (dx < 0 && current < maxIndex) {
      const byDistance = passedDistance;
      const byVelocity = passedVelocity && velocity < 0;
      if (byDistance || byVelocity) next = current + 1;
    } else if (dx > 0 && current > 0) {
      const byDistance = passedDistance;
      const byVelocity = passedVelocity && velocity > 0;
      if (byDistance || byVelocity) next = current - 1;
    }

    setDragOffsetPx(0);
    setIndex(next);
    suppressBackdropUntilRef.current =
      performance.now() + BACKDROP_CLOSE_SUPPRESS_MS;

    window.setTimeout(() => {
      swipeRef.current.moved = false;
    }, BACKDROP_CLOSE_SUPPRESS_MS);
  }

  const trackTranslatePx = -(index * layout.columnWidth) + dragOffsetPx;
  const trackTransition =
    dragging || prefersReducedMotion()
      ? "none"
      : `transform ${SWIPE_TRANSITION_MS}ms ${PROMO_EASE}`;

  const activeFrame = layout.frames[index] ?? layout.frames[0];
  // Keep the close button out of the sliding track, including keyboard navigation.
  const [settledIndex, setSettledIndex] = useState(-1);
  useEffect(() => {
    if (!visible || index === settledIndex) return;
    const timer = window.setTimeout(() => setSettledIndex(index), SWIPE_TRANSITION_MS);
    return () => window.clearTimeout(timer);
  }, [visible, index, settledIndex]);
  const reduced = prefersReducedMotion();
  const settled = reduced || settledIndex === index;
  const showClose = visible && !dragging && settled;

  const primary = posters[0];
  if (!mounted || !open || !primary) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex overscroll-contain items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <button
        type="button"
        className={`absolute inset-0 touch-manipulation bg-stone-950/55 transition-opacity motion-reduce:transition-none sm:backdrop-blur-sm ${
          visible ? "opacity-100" : "opacity-0"
        }`}
        style={{ transitionTimingFunction: PROMO_EASE, transitionDuration: (visible ? OPEN_ANIMATION_MS : CLOSE_ANIMATION_MS) + "ms" }}
        aria-label="Schließen"
        onClick={onBackdropClose}
      />
      <button
        ref={closeButtonRef}
        type="button"
        onPointerDown={onCloseIconPointerDown}
        onPointerUp={onCloseIconPointerUp}
        onPointerCancel={onCloseIconPointerCancel}
        onClick={onCloseIconClick}
        onKeyDown={onCloseIconKeyDown}
        className="absolute z-30 flex touch-manipulation items-center justify-center rounded-full border shadow-lg focus-visible:outline-2 focus-visible:outline-amber-100"
        style={{
          width: 44, height: 44,
          background: "#24160f", color: "#ffebc8", borderColor: "#ddbc85",
          left: "50%", top: "50%",
          transform: `translate3d(${activeFrame.w / 2 - 32}px,${-activeFrame.h / 2 - 14}px,0)`,
          opacity: showClose ? 1 : 0,
          pointerEvents: showClose ? "auto" : "none",
          transition: reduced || !showClose ? "none" : "opacity 160ms ease-out 80ms",
        }}
        aria-label="Schließen"
      >
        <svg
          className="h-5 w-5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={1.75}
          aria-hidden
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M6 18 18 6M6 6l12 12"
          />
        </svg>
      </button>
      <div
        ref={panelRef}
        className="relative z-10 shrink-0 will-change-transform"
        style={{
          width: multiple ? layout.columnWidth : activeFrame.w,
          opacity: visible ? 1 : 0,
          transform: visible ? "translateY(0)" : "translateY(48px)",
          transition: reduced ? "none" : visible
            ? `opacity 320ms ease, transform ${OPEN_ANIMATION_MS}ms ${PROMO_EASE}`
            : `opacity 240ms ease, transform ${CLOSE_ANIMATION_MS}ms cubic-bezier(.4,0,.7,.5)`,
        }}
      >
        <h2 id={titleId} className="sr-only">
          Aktion
        </h2>
        {multiple ? (
          <div
            className="relative w-full"
            style={{ height: layout.trackMinHeight }}
          >
            <div
              id={scrollerId}
              ref={trackViewportRef}
              className="h-full w-full touch-pan-y overflow-hidden overscroll-x-contain"
              style={{ height: layout.trackMinHeight }}
              aria-label="Aktionen"
              onPointerDown={onTrackPointerDown}
              onPointerMove={onTrackPointerMove}
              onPointerUp={finishTrackGesture}
              onPointerCancel={finishTrackGesture}
            >
              <div
                className="flex h-full will-change-transform"
                style={{
                  width: layout.columnWidth * posters.length,
                  transform: `translate3d(${trackTranslatePx}px, 0, 0)`,
                  transition: trackTransition,
                }}
              >
                {posters.map((poster, posterIndex) => {
                  const frame = layout.frames[posterIndex];
                  const slideOffset = Math.max(
                    0,
                    (layout.trackMinHeight - frame.h) / 2,
                  );
                  return (
                    <div
                      key={poster.id}
                      className="flex shrink-0 justify-center"
                      style={{ width: layout.columnWidth }}
                    >
                      <div
                        className="shrink-0"
                        style={{ paddingTop: slideOffset }}
                      >
                        <PromoCard
                          poster={poster}
                          frame={frame}
                          posterIndex={posterIndex}
                          onNaturalDimensions={(dimensions) =>
                            rememberDimensions(poster.id, dimensions)
                          }
                          onLinkClick={onPosterLinkClick}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div
              className="absolute left-0 flex w-full justify-center gap-3"
              style={{
                top: `calc(50% + ${activeFrame.h / 2 + 16}px)`,
                transition: reduced ? "none" : `top ${SWIPE_TRANSITION_MS}ms ${PROMO_EASE}`,
              }}
            >
              <button
                type="button"
                className={PROMO_ARROW_CLASS}
                aria-label="Vorherige Aktion"
                aria-controls={scrollerId}
                onClick={() => goTo(index - 1)}
              >
                <svg
                  className="h-6 w-6"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2.25}
                  aria-hidden
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15 6 9 12l6 6"
                  />
                </svg>
              </button>
              <button
                type="button"
                className={PROMO_ARROW_CLASS}
                aria-label="Nächste Aktion"
                aria-controls={scrollerId}
                onClick={() => goTo(index + 1)}
              >
                <svg
                  className="h-6 w-6"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2.25}
                  aria-hidden
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="m9 6 6 6-6 6"
                  />
                </svg>
              </button>
            </div>
          </div>
        ) : (
          <PromoCard
            poster={primary}
            frame={layout.frames[0]}
            posterIndex={0}
            onNaturalDimensions={(dimensions) =>
              rememberDimensions(primary.id, dimensions)
            }
            onLinkClick={onPosterLinkClick}
          />
        )}
      </div>
    </div>
  );
}
