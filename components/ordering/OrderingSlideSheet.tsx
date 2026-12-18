"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
  type TouchEvent as ReactTouchEvent,
} from "react";
import { acquireBodyScrollLock } from "@/components/ordering/body-scroll-lock";
import { IconClose } from "@/components/ordering/ordering-icons";

const SHEET_DURATION_MS = 300;
const DRAG_SNAP_MS = 220;
const DRAG_SNAP_EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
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
  /** Touch sequence being observed (header or body at scroll top). */
  tracking: boolean;
  /** Sheet is following the finger downward. */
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
  const [visible, setVisible] = useState(false);
  const [displayChildren, setDisplayChildren] = useState<ReactNode>(null);
  const [dragY, setDragY] = useState(0);
  const [dragTransition, setDragTransition] = useState(false);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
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
  const dismissTimerRef = useRef<number | null>(null);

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
    if (dismissTimerRef.current) {
      clearTimeout(dismissTimerRef.current);
      dismissTimerRef.current = null;
    }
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

  const resetDrag = useCallback(() => {
    clearDragSession();
    setDragY(0);
    setDragTransition(false);
  }, [clearDragSession]);

  const finishUnmount = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    resetDrag();
    setMounted(false);
    const previous = restoreFocusRef.current;
    restoreFocusRef.current = null;
    if (previous && document.contains(previous)) {
      previous.focus({ preventScroll: true });
    }
  }, [resetDrag]);

  useEffect(() => {
    let cancelled = false;

    if (open) {
      clearDragSession();
      restoreFocusRef.current = document.activeElement as HTMLElement | null;
      queueMicrotask(() => {
        if (cancelled) return;
        setDragY(0);
        setDragTransition(false);
        setMounted(true);
        if (prefersReducedMotion()) {
          setVisible(true);
          return;
        }
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            if (!cancelled) setVisible(true);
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
      setDragY(0);
      setDragTransition(false);
      setVisible(false);
    });

    if (prefersReducedMotion()) {
      queueMicrotask(() => {
        if (!cancelled) finishUnmount();
      });
      return () => {
        cancelled = true;
      };
    }

    closeTimerRef.current = setTimeout(() => {
      if (!cancelled) finishUnmount();
    }, SHEET_DURATION_MS + 40);

    return () => {
      cancelled = true;
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
    };
  }, [open, mounted, finishUnmount, clearDragSession]);

  useEffect(() => {
    if (!mounted) return;
    return acquireBodyScrollLock();
  }, [mounted]);

  useEffect(() => {
    if (!mounted || !visible) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onRequestClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mounted, visible, onRequestClose]);

  const snapBack = useCallback(() => {
    setDragTransition(true);
    setDragY(0);
    window.setTimeout(() => setDragTransition(false), DRAG_SNAP_MS);
  }, []);

  const dismissByDrag = useCallback(() => {
    const panelHeight = panelRef.current?.offsetHeight ?? window.innerHeight;
    setDragTransition(true);
    setDragY(panelHeight);
    dismissTimerRef.current = window.setTimeout(() => {
      dismissTimerRef.current = null;
      resetDrag();
      onRequestClose();
    }, DRAG_SNAP_MS);
  }, [onRequestClose, resetDrag]);

  const endDrag = useCallback(() => {
    const session = dragSessionRef.current;
    if (!session.tracking) return;
    session.tracking = false;

    if (!session.active) {
      return;
    }
    session.active = false;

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
    if (!isBottomSheetViewport()) return;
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
    setDragTransition(false);
  }, []);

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
        return;
      }
      session.active = true;
      session.startY = y;
      session.startTime = performance.now();
      setDragY(0);
      return;
    }

    if (!session.active) return;

    if (deltaY <= 0) {
      setDragTransition(false);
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
    if (!isBottomSheetViewport()) return;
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
    setDragTransition(false);
  }, []);

  const cancelDrag = useCallback(() => {
    if (!dragSessionRef.current.tracking) return;
    endDrag();
  }, [endDrag]);

  if (!mounted) return null;

  const backdropOpacity =
    visible && dragY > 0
      ? Math.max(0, 0.4 * (1 - Math.min(dragY / 320, 1)))
      : visible
        ? 0.4
        : 0;

  const panelDragStyle =
    dragY > 0 || dragTransition
      ? {
          transform: `translateY(${dragY}px)`,
          transition:
            dragTransition && !prefersReducedMotion()
              ? `transform ${DRAG_SNAP_MS}ms ${DRAG_SNAP_EASE}`
              : "none",
        }
      : undefined;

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

  return (
    <div
      className={`fixed inset-0 overscroll-none ${layer === "above" ? "z-[70]" : "z-[60]"}`}
      role="presentation"
    >
      <button
        type="button"
        aria-label="Schließen"
        className="absolute inset-0 touch-none overscroll-none bg-stone-950 motion-reduce:transition-none motion-reduce:duration-0 transition-opacity duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]"
        style={{ opacity: backdropOpacity }}
        onClick={onRequestClose}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`safe-area-pb absolute inset-x-0 bottom-0 flex max-h-[min(88vh,100dvh)] flex-col overflow-hidden overscroll-none rounded-t-3xl bg-[#faf7f2] shadow-2xl motion-reduce:transition-none motion-reduce:duration-0 lg:inset-x-auto lg:top-0 lg:right-0 lg:bottom-0 lg:left-auto lg:h-full lg:max-h-none lg:w-full lg:max-w-md lg:rounded-none lg:rounded-l-3xl ${
          panelDragStyle
            ? ""
            : visible
              ? "translate-y-0 lg:translate-x-0 lg:translate-y-0 transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]"
              : "translate-y-full lg:translate-x-full lg:translate-y-0 transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]"
        }`}
        style={panelDragStyle}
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