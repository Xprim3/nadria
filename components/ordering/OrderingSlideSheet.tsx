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

const SHEET_DURATION_MS = 200;

const HEADER_SWIPE_DOWN_PX = 40;
const BODY_SWIPE_DOWN_PX = 55;

function prefersReducedMotion() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function isInteractiveTouchTarget(target: EventTarget | null) {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest(
      "input, select, textarea, button, a, label, [role='button'], [data-sheet-no-drag]",
    ),
  );
}

type SwipeTouchRef = {
  startY: number;
  startX: number;
  active: boolean;
  fromBody: boolean;
  closeRequested: boolean;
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
  desktopVariant = "drawer",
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
  desktopVariant?: "drawer" | "modal";
}) {
  const fallbackTitleId = useId();
  const titleId = labelledBy ?? fallbackTitleId;
  const [mounted, setMounted] = useState(open);
  const [visible, setVisible] = useState(false);
  const [displayChildren, setDisplayChildren] = useState<ReactNode>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const internalBodyRef = useRef<HTMLDivElement | null>(null);
  const swipeTouchRef = useRef<SwipeTouchRef>({
    startY: 0,
    startX: 0,
    active: false,
    fromBody: false,
    closeRequested: false,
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

  const resetSwipeTouch = useCallback(() => {
    swipeTouchRef.current = {
      startY: 0,
      startX: 0,
      active: false,
      fromBody: false,
      closeRequested: false,
    };
  }, []);

  const finishUnmount = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    resetSwipeTouch();
    setMounted(false);
    setVisible(false);
    const previous = restoreFocusRef.current;
    restoreFocusRef.current = null;
    if (previous && document.contains(previous)) {
      previous.focus({ preventScroll: true });
    }
  }, [resetSwipeTouch]);

  useEffect(() => {
    let cancelled = false;

    if (open) {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
      resetSwipeTouch();
      restoreFocusRef.current = document.activeElement as HTMLElement | null;
      queueMicrotask(() => {
        if (cancelled) return;
        setMounted(true);
        setVisible(false);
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

    resetSwipeTouch();

    queueMicrotask(() => {
      if (cancelled) return;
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
  }, [open, mounted, finishUnmount, resetSwipeTouch]);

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

  const requestCloseFromSwipe = useCallback(() => {
    const touch = swipeTouchRef.current;
    if (touch.closeRequested) return;
    touch.closeRequested = true;
    touch.active = false;
    onRequestClose();
  }, [onRequestClose]);

  const onHeaderTouchStart = useCallback((event: ReactTouchEvent) => {
    const t = event.touches[0];
    if (!t) return;
    swipeTouchRef.current = {
      startY: t.clientY,
      startX: t.clientX,
      active: true,
      fromBody: false,
      closeRequested: false,
    };
  }, []);

  const onBodyTouchStart = useCallback((event: ReactTouchEvent) => {
    if (isInteractiveTouchTarget(event.target)) return;
    const body = internalBodyRef.current;
    if (!body || body.scrollTop > 0) return;
    const t = event.touches[0];
    if (!t) return;
    swipeTouchRef.current = {
      startY: t.clientY,
      startX: t.clientX,
      active: true,
      fromBody: true,
      closeRequested: false,
    };
  }, []);

  const onSwipeTouchMove = useCallback(
    (event: ReactTouchEvent) => {
      const touch = swipeTouchRef.current;
      if (!touch.active || touch.closeRequested) return;
      const t = event.touches[0];
      if (!t) return;

      const deltaY = t.clientY - touch.startY;
      const deltaX = t.clientX - touch.startX;
      const threshold = touch.fromBody ? BODY_SWIPE_DOWN_PX : HEADER_SWIPE_DOWN_PX;

      if (deltaY >= threshold && deltaY > Math.abs(deltaX)) {
        requestCloseFromSwipe();
      }
    },
    [requestCloseFromSwipe],
  );

  const onSwipeTouchEnd = useCallback(() => {
    if (!swipeTouchRef.current.closeRequested) {
      resetSwipeTouch();
    }
  }, [resetSwipeTouch]);

  if (!mounted) return null;

  const isDesktopModal = desktopVariant === "modal";

  const sheetOpenClass = (() => {
    if (isDesktopModal) {
      return visible
        ? "translate-y-0 opacity-100 sm:translate-y-0 sm:opacity-100 lg:translate-y-0 lg:scale-100 lg:opacity-100"
        : "translate-y-full opacity-100 sm:translate-y-4 sm:opacity-0 lg:translate-y-2 lg:scale-95 lg:opacity-0";
    }
    return visible
      ? "translate-y-0 opacity-100 lg:translate-x-0"
      : "translate-y-full opacity-100 sm:translate-y-4 sm:opacity-0 lg:translate-x-full lg:translate-y-0 lg:opacity-100";
  })();

  const backdropClass = visible
    ? "opacity-100"
    : "pointer-events-none opacity-0";

  const shellClass = isDesktopModal
    ? "lg:flex lg:items-center lg:justify-center lg:p-6"
    : "";

  const dialogTransitionClass = isDesktopModal
    ? "motion-reduce:transition-none transition-[transform,opacity] duration-200 ease-out"
    : "motion-reduce:transition-none transition-transform duration-200 ease-out";

  const dialogLayoutClass = isDesktopModal
    ? "lg:relative lg:inset-x-auto lg:bottom-auto lg:left-auto lg:top-auto lg:h-auto lg:w-full lg:max-w-lg lg:max-h-[min(86vh,720px)] lg:origin-center lg:rounded-[28px] lg:border lg:border-stone-200/80 lg:shadow-[0_28px_90px_rgba(68,64,60,0.2)] lg:ring-1 lg:ring-stone-900/5"
    : "lg:inset-x-auto lg:top-0 lg:right-0 lg:bottom-0 lg:left-auto lg:h-full lg:max-h-none lg:w-full lg:max-w-md lg:rounded-none lg:rounded-l-3xl";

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
      className={`fixed inset-0 overscroll-none ${layer === "above" ? "z-[70]" : "z-[60]"} ${shellClass}`}
      role="presentation"
    >
      <button
        type="button"
        aria-label="Schließen"
        className={`touch-manipulation absolute inset-0 overscroll-none bg-stone-950/40 motion-reduce:transition-none transition-opacity duration-200 ease-out ${backdropClass}`}
        onClick={onRequestClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`ordering-slide-sheet-panel safe-area-pb absolute inset-x-0 bottom-0 flex flex-col overflow-hidden overscroll-none rounded-t-3xl bg-[#faf7f2] shadow-lg ${dialogTransitionClass} ${dialogLayoutClass} ${sheetOpenClass}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="shrink-0 touch-none overscroll-none lg:touch-auto"
          onTouchStart={onHeaderTouchStart}
          onTouchMove={onSwipeTouchMove}
          onTouchEnd={onSwipeTouchEnd}
          onTouchCancel={onSwipeTouchEnd}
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
          onTouchStart={onBodyTouchStart}
          onTouchMove={onSwipeTouchMove}
          onTouchEnd={onSwipeTouchEnd}
          onTouchCancel={onSwipeTouchEnd}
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