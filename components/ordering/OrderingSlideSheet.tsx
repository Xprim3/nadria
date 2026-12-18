"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
  type TouchEvent as ReactTouchEvent,
} from "react";
import { acquireBodyScrollLock } from "@/components/ordering/body-scroll-lock";
import { IconClose } from "@/components/ordering/ordering-icons";

const SHEET_TRANSITION_MS = 240;
const SHEET_EASE = "cubic-bezier(0.32, 0.72, 0, 1)";
const BACKDROP_FADE_MS = 240;
const DISMISS_DRAG_PX = 90;
const DISMISS_VELOCITY_PX_MS = 0.45;
const DISMISS_MIN_VELOCITY_DRAG_PX = 30;
const BODY_PULL_START_PX = 6;

function prefersReducedMotion() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function isBottomSheetViewport() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(max-width: 1023px)").matches;
}

function isInteractiveTouchTarget(target: EventTarget | null) {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest(
      "input, select, textarea, button, a, label, [role='button'], [data-sheet-no-drag]",
    ),
  );
}

type DragSession = {
  tracking: boolean;
  active: boolean;
  startY: number;
  startTime: number;
  lastY: number;
  lastTime: number;
  fromBody: boolean;
};

export function OrderingSlideSheet({
  open,
  onRequestClose,
  children,
  title,
  labelledBy,
  layer = "base",
  header,
  footer,
  bodyRef,
}: {
  open: boolean;
  onRequestClose: () => void;
  children: ReactNode;
  title?: string;
  labelledBy?: string;
  layer?: "base" | "above";
  header?: ReactNode;
  footer?: ReactNode;
  bodyRef?: RefObject<HTMLDivElement | null>;
}) {
  const fallbackTitleId = useId();
  const titleId = labelledBy ?? fallbackTitleId;
  const [mounted, setMounted] = useState(open);
  /** Sheet is in the open (settled) position; false while entering, exiting, or closed. */
  const [settledOpen, setSettledOpen] = useState(false);
  const [displayChildren, setDisplayChildren] = useState<ReactNode>(null);
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  /** Animate transform (not actively following finger). */
  const [motionEnabled, setMotionEnabled] = useState(false);
  /** Drag-dismiss or parent close is animating off-screen; never zero dragY mid-animation. */
  const [closing, setClosing] = useState(false);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dismissTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const internalBodyRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const dragSessionRef = useRef<DragSession>({
    tracking: false,
    active: false,
    startY: 0,
    startTime: 0,
    lastY: 0,
    lastTime: 0,
    fromBody: false,
  });

  const mergeBodyRef = useCallback(
    (node: HTMLDivElement | null) => {
      internalBodyRef.current = node;
      if (bodyRef) {
        bodyRef.current = node;
      }
    },
    [bodyRef],
  );

  useEffect(() => {
    if (children != null) {
      queueMicrotask(() => setDisplayChildren(children));
    }
  }, [children]);

  const clearDragSession = useCallback(() => {
    dragSessionRef.current = {
      tracking: false,
      active: false,
      startY: 0,
      startTime: 0,
      lastY: 0,
      lastTime: 0,
      fromBody: false,
    };
  }, []);

  const resetAfterUnmount = useCallback(() => {
    clearDragSession();
    setDragY(0);
    setIsDragging(false);
    setMotionEnabled(false);
    setClosing(false);
  }, [clearDragSession]);

  const finishUnmount = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (dismissTimerRef.current) {
      clearTimeout(dismissTimerRef.current);
      dismissTimerRef.current = null;
    }
    setMounted(false);
    setSettledOpen(false);
    resetAfterUnmount();
    const previous = restoreFocusRef.current;
    restoreFocusRef.current = null;
    if (previous && document.contains(previous)) {
      previous.focus({ preventScroll: true });
    }
  }, [resetAfterUnmount]);

  const scheduleFinishUnmount = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
    }
    const delay = prefersReducedMotion() ? 0 : SHEET_TRANSITION_MS + 32;
    closeTimerRef.current = setTimeout(() => {
      closeTimerRef.current = null;
      finishUnmount();
    }, delay);
  }, [finishUnmount]);

  const animatePanelClosed = useCallback(() => {
    const mobile = isBottomSheetViewport();
    setIsDragging(false);
    setMotionEnabled(true);
    setSettledOpen(false);
    setClosing(true);

    if (mobile && dragY > 0) {
      const panelHeight = panelRef.current?.offsetHeight ?? window.innerHeight;
      requestAnimationFrame(() => {
        setDragY(panelHeight);
      });
    }

    scheduleFinishUnmount();
  }, [scheduleFinishUnmount, dragY]);

  useEffect(() => {
    let cancelled = false;

    if (open) {
      if (dismissTimerRef.current) {
        clearTimeout(dismissTimerRef.current);
        dismissTimerRef.current = null;
      }
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
      clearDragSession();
      restoreFocusRef.current = document.activeElement as HTMLElement | null;
      queueMicrotask(() => {
        if (cancelled) return;
        resetAfterUnmount();
        setMounted(true);
        setSettledOpen(false);
        setMotionEnabled(false);
        if (prefersReducedMotion()) {
          setSettledOpen(true);
          return;
        }
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            if (!cancelled) {
              setMotionEnabled(true);
              setSettledOpen(true);
            }
          });
        });
      });
      return () => {
        cancelled = true;
      };
    }

    if (!mounted) return;

    clearDragSession();

    queueMicrotask(() => {
      if (cancelled) return;
      setIsDragging(false);
      if (closing) {
        scheduleFinishUnmount();
        return;
      }
      animatePanelClosed();
    });

    return () => {
      cancelled = true;
    };
  }, [
    open,
    mounted,
    closing,
    clearDragSession,
    resetAfterUnmount,
    animatePanelClosed,
    scheduleFinishUnmount,
  ]);

  useEffect(() => {
    if (!mounted) return;
    return acquireBodyScrollLock();
  }, [mounted]);

  useEffect(() => {
    if (!mounted || !settledOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onRequestClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mounted, settledOpen, onRequestClose]);

  const snapBack = useCallback(() => {
    setIsDragging(false);
    setMotionEnabled(true);
    setDragY(0);
    window.setTimeout(() => setMotionEnabled(false), SHEET_TRANSITION_MS);
  }, []);

  const dismissByDrag = useCallback(() => {
    const panelHeight = panelRef.current?.offsetHeight ?? window.innerHeight;
    setIsDragging(false);
    setMotionEnabled(true);
    setSettledOpen(false);
    setClosing(true);
    requestAnimationFrame(() => {
      setDragY(panelHeight);
    });

    if (dismissTimerRef.current) {
      clearTimeout(dismissTimerRef.current);
    }
    const delay = prefersReducedMotion() ? 0 : SHEET_TRANSITION_MS;
    dismissTimerRef.current = setTimeout(() => {
      dismissTimerRef.current = null;
      onRequestClose();
    }, delay);
  }, [onRequestClose]);

  const endDrag = useCallback(() => {
    const session = dragSessionRef.current;
    if (!session.tracking) return;
    session.tracking = false;

    if (!session.active) {
      return;
    }
    session.active = false;
    setIsDragging(false);

    const totalDelta = session.lastY - session.startY;
    const elapsed = Math.max(1, performance.now() - session.startTime);
    const velocity = totalDelta / elapsed;

    const shouldDismiss =
      totalDelta >= DISMISS_DRAG_PX ||
      (velocity > DISMISS_VELOCITY_PX_MS &&
        totalDelta >= DISMISS_MIN_VELOCITY_DRAG_PX);

    if (shouldDismiss) {
      dismissByDrag();
    } else {
      snapBack();
    }
  }, [dismissByDrag, snapBack]);

  const beginHeaderDrag = useCallback((event: ReactTouchEvent) => {
    if (!isBottomSheetViewport() || closing) return;
    const y = event.touches[0]?.clientY;
    if (y === undefined) return;
    const now = performance.now();
    dragSessionRef.current = {
      tracking: true,
      active: true,
      startY: y,
      startTime: now,
      lastY: y,
      lastTime: now,
      fromBody: false,
    };
    setIsDragging(true);
    setMotionEnabled(false);
  }, [closing]);

  const moveDrag = useCallback((event: ReactTouchEvent) => {
    const session = dragSessionRef.current;
    if (!session.tracking) return;
    const y = event.touches[0]?.clientY;
    if (y === undefined) return;

    const deltaY = y - session.startY;
    if (session.fromBody && !session.active) {
      if (deltaY <= BODY_PULL_START_PX) return;
      if (internalBodyRef.current && internalBodyRef.current.scrollTop > 0) {
        session.tracking = false;
        setIsDragging(false);
        return;
      }
      session.active = true;
      session.startY = y;
      session.startTime = performance.now();
      setIsDragging(true);
      setMotionEnabled(false);
      setDragY(0);
      return;
    }

    if (!session.active) return;

    if (deltaY <= 0) {
      setMotionEnabled(false);
      setDragY(0);
      session.lastY = y;
      session.lastTime = performance.now();
      return;
    }

    event.preventDefault();
    session.lastY = y;
    session.lastTime = performance.now();
    setDragY(deltaY);
  }, []);

  const beginBodyDrag = useCallback((event: ReactTouchEvent) => {
    if (!isBottomSheetViewport() || closing) return;
    if (isInteractiveTouchTarget(event.target)) return;
    const body = internalBodyRef.current;
    if (!body || body.scrollTop > 0) return;
    const y = event.touches[0]?.clientY;
    if (y === undefined) return;
    const now = performance.now();
    dragSessionRef.current = {
      tracking: true,
      active: false,
      startY: y,
      startTime: now,
      lastY: y,
      lastTime: now,
      fromBody: true,
    };
    setMotionEnabled(false);
  }, [closing]);

  const cancelDrag = useCallback(() => {
    if (!dragSessionRef.current.tracking) return;
    endDrag();
  }, [endDrag]);

  if (!mounted) return null;

  const mobile = isBottomSheetViewport();
  const reduceMotion = prefersReducedMotion();

  const panelStyle: CSSProperties = {};
  if (mobile) {
    let translateY: string;
    if (isDragging) {
      translateY = `${Math.max(0, dragY)}px`;
    } else if (settledOpen && !closing) {
      translateY = "0px";
    } else if (closing) {
      translateY = dragY > 0 ? `${Math.max(0, dragY)}px` : "100%";
    } else {
      translateY = "100%";
    }
    panelStyle.transform = `translate3d(0, ${translateY}, 0)`;
    panelStyle.transition =
      isDragging || reduceMotion || !motionEnabled
        ? "none"
        : `transform ${SHEET_TRANSITION_MS}ms ${SHEET_EASE}`;
  }

  let backdropOpacity = 0;
  if (settledOpen && !closing) {
    if (isDragging && dragY > 0) {
      backdropOpacity = Math.max(0, 0.4 * (1 - Math.min(dragY / 320, 1)));
    } else {
      backdropOpacity = 0.4;
    }
  } else if (closing || dragY > 0) {
    backdropOpacity = 0;
  }

  const defaultHeader = (
    <div className="relative z-10 flex shrink-0 touch-none overscroll-none border-b border-stone-200/70 bg-[#faf7f2] px-3 pb-2 pt-[max(0.5rem,env(safe-area-inset-top,0px))] lg:px-4 lg:pb-3 lg:pt-4">
      <div
        className="pointer-events-none absolute inset-x-0 top-2 flex justify-center lg:hidden"
        aria-hidden
      >
        <div className="h-1 w-10 rounded-full bg-stone-300" />
      </div>
      {title && !labelledBy ? (
        <span id={titleId} className="sr-only">
          {title}
        </span>
      ) : null}
      <button
        type="button"
        onClick={onRequestClose}
        aria-label="Schließen"
        className="touch-manipulation relative ml-auto hidden h-11 w-11 shrink-0 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-800 shadow-sm transition hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-900/40 sm:inline-flex"
      >
        <IconClose className="h-5 w-5" />
      </button>
    </div>
  );

  const desktopPanelClass =
    settledOpen && !closing
      ? "lg:translate-x-0"
      : "lg:translate-x-full";

  return (
    <div
      className={`fixed inset-0 overscroll-none ${layer === "above" ? "z-[70]" : "z-[60]"}`}
      role="presentation"
    >
      <button
        type="button"
        aria-label="Schließen"
        className="absolute inset-0 touch-none overscroll-none bg-stone-950 motion-reduce:transition-none"
        style={{
          opacity: backdropOpacity,
          transition: reduceMotion
            ? "none"
            : `opacity ${BACKDROP_FADE_MS}ms ease-out`,
        }}
        onClick={onRequestClose}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`safe-area-pb absolute inset-x-0 bottom-0 flex max-h-[min(88vh,100dvh)] flex-col overflow-hidden overscroll-none rounded-t-3xl bg-[#faf7f2] shadow-2xl motion-reduce:transition-none lg:inset-x-auto lg:top-0 lg:right-0 lg:bottom-0 lg:left-auto lg:h-full lg:max-h-none lg:w-full lg:max-w-md lg:rounded-none lg:rounded-l-3xl lg:transition-transform lg:duration-300 lg:ease-[cubic-bezier(0.32,0.72,0,1)] ${desktopPanelClass}`}
        style={mobile ? panelStyle : undefined}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="shrink-0 touch-none overscroll-none lg:touch-auto"
          onTouchStart={beginHeaderDrag}
          onTouchMove={moveDrag}
          onTouchEnd={endDrag}
          onTouchCancel={cancelDrag}
        >
          {header ?? defaultHeader}
        </div>
        <div
          ref={mergeBodyRef}
          className={`min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-3 lg:px-5 lg:pt-4 ${
            footer
              ? "pb-3"
              : "pb-[max(1rem,env(safe-area-inset-bottom,0px))]"
          }`}
          onTouchStart={beginBodyDrag}
          onTouchMove={moveDrag}
          onTouchEnd={endDrag}
          onTouchCancel={cancelDrag}
        >
          {displayChildren}
        </div>
        {footer ? (
          <div className="shrink-0 touch-none overscroll-none border-t border-stone-200/70 bg-[#faf7f2] px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] lg:px-5">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}