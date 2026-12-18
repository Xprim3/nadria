"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { acquireBodyScrollLock } from "@/components/ordering/body-scroll-lock";
import { IconClose } from "@/components/ordering/ordering-icons";

const SHEET_DURATION_MS = 300;

function prefersReducedMotion() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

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
  /** Raise above another open sheet (e.g. dish customization over cart). */
  layer?: "base" | "above";
  /** Replaces the default close-only header bar. */
  header?: ReactNode;
  /** Pinned below the scroll area (e.g. checkout CTA). */
  footer?: ReactNode;
  bodyRef?: RefObject<HTMLDivElement | null>;
}) {
  const fallbackTitleId = useId();
  const titleId = labelledBy ?? fallbackTitleId;
  const [mounted, setMounted] = useState(open);
  const [visible, setVisible] = useState(false);
  const [displayChildren, setDisplayChildren] = useState<ReactNode>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (children != null) {
      queueMicrotask(() => setDisplayChildren(children));
    }
  }, [children]);

  const finishUnmount = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setMounted(false);
    const previous = restoreFocusRef.current;
    restoreFocusRef.current = null;
    if (previous && document.contains(previous)) {
      previous.focus({ preventScroll: true });
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    if (open) {
      restoreFocusRef.current = document.activeElement as HTMLElement | null;
      queueMicrotask(() => {
        if (cancelled) return;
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
  }, [open, mounted, finishUnmount]);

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

  if (!mounted) return null;

  return (
    <div
      className={`fixed inset-0 overscroll-none ${layer === "above" ? "z-[70]" : "z-[60]"}`}
      role="presentation"
    >
      <button
        type="button"
        aria-label="Schließen"
        className={`absolute inset-0 touch-none overscroll-none bg-stone-950/40 motion-reduce:transition-none ${
          visible ? "opacity-100" : "opacity-0"
        } transition-opacity duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:duration-0`}
        onClick={onRequestClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`safe-area-pb absolute inset-x-0 bottom-0 flex max-h-[min(88vh,100dvh)] flex-col overflow-hidden overscroll-none rounded-t-3xl bg-[#faf7f2] shadow-2xl motion-reduce:transition-none motion-reduce:duration-0 ${
          visible
            ? "translate-y-0 lg:translate-x-0 lg:translate-y-0"
            : "translate-y-full lg:translate-x-full lg:translate-y-0"
        } transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] lg:inset-x-auto lg:top-0 lg:right-0 lg:bottom-0 lg:left-auto lg:h-full lg:max-h-none lg:w-full lg:max-w-md lg:rounded-none lg:rounded-l-3xl`}
        onClick={(e) => e.stopPropagation()}
      >
        {header ?? (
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
              className="touch-manipulation relative ml-auto inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-800 shadow-sm transition hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-900/40"
            >
              <IconClose className="h-5 w-5" />
            </button>
          </div>
        )}
        <div
          ref={bodyRef}
          className={`min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-3 lg:px-5 lg:pt-4 ${
            footer
              ? "pb-3"
              : "pb-[max(1rem,env(safe-area-inset-bottom,0px))]"
          }`}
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