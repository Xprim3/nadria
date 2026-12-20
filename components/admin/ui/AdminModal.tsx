"use client";

import type { ReactNode } from "react";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import { acquireBodyScrollLock } from "@/components/ordering/body-scroll-lock";
import { AdminButton } from "@/components/admin/ui/AdminButton";
import {
  adminDialogUnmountDelayMs,
} from "@/lib/admin/admin-dialog-motion";

function prefersReducedMotion() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export type AdminModalSize = "md" | "lg";

const PANEL_MAX_WIDTH: Record<AdminModalSize, string> = {
  md: "sm:max-w-lg",
  lg: "sm:max-w-2xl",
};

export type AdminModalLayer = "base" | "stacked";

const LAYER_Z_CLASS: Record<AdminModalLayer, string> = {
  base: "z-50",
  stacked: "z-[60]",
};

export function AdminModal({
  open,
  title,
  description,
  children,
  onClose,
  onExitComplete,
  footer,
  size = "md",
  headerExtra,
  layer = "base",
  disableEscapeClose = false,
}: {
  open: boolean;
  title: string;
  description?: string;
  children?: ReactNode;
  onClose: () => void;
  onExitComplete?: () => void;
  footer?: ReactNode;
  size?: AdminModalSize;
  headerExtra?: ReactNode;
  layer?: AdminModalLayer;
  disableEscapeClose?: boolean;
}) {
  const titleId = useId();
  const descId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(open);
  const [visible, setVisible] = useState(false);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isClient = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  const finishUnmount = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setMounted(false);
    setVisible(false);
    onExitComplete?.();
    const previous = restoreFocusRef.current;
    restoreFocusRef.current = null;
    if (previous && document.contains(previous)) {
      previous.focus({ preventScroll: true });
    }
  }, [onExitComplete]);

  useEffect(() => {
    let cancelled = false;

    if (open) {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
      restoreFocusRef.current = document.activeElement as HTMLElement | null;
      queueMicrotask(() => {
        if (cancelled) return;
        setMounted(true);
        setVisible(false);
        if (prefersReducedMotion()) {
          setVisible(true);
          queueMicrotask(() => panelRef.current?.focus());
          return;
        }
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            if (!cancelled) {
              setVisible(true);
              panelRef.current?.focus();
            }
          });
        });
      });
      return () => {
        cancelled = true;
      };
    }

    if (!mounted) return;

    queueMicrotask(() => {
      if (!cancelled) setVisible(false);
    });

    const delay = adminDialogUnmountDelayMs(prefersReducedMotion());
    if (delay === 0) {
      queueMicrotask(() => {
        if (!cancelled) finishUnmount();
      });
      return () => {
        cancelled = true;
      };
    }

    closeTimerRef.current = setTimeout(() => {
      if (!cancelled) finishUnmount();
    }, delay);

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
    if (!mounted || !visible || disableEscapeClose) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mounted, visible, onClose, disableEscapeClose]);

  if (!mounted || !isClient) return null;

  const backdropClass = visible
    ? "opacity-100"
    : "pointer-events-none opacity-0";

  const panelMotionClass = visible
    ? "translate-y-0 opacity-100 sm:translate-y-0 sm:scale-100 sm:opacity-100"
    : "translate-y-full opacity-100 sm:translate-y-2 sm:scale-[0.98] sm:opacity-0";

  const portal = (
    <div
      className={[
        "fixed inset-0 flex items-end justify-center p-0 sm:items-center sm:p-4",
        LAYER_Z_CLASS[layer],
      ].join(" ")}
      role="presentation"
    >
      <button
        type="button"
        className={[
          "absolute inset-0 bg-ink/40 motion-reduce:transition-none transition-opacity duration-200 ease-out",
          backdropClass,
        ].join(" ")}
        aria-label="Close dialog"
        onClick={onClose}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className={[
          "relative z-10 flex max-h-[min(90dvh,720px)] w-full flex-col overflow-hidden rounded-t-card border border-border bg-surface shadow-xl motion-reduce:transition-none transition-[transform,opacity] duration-200 ease-out sm:max-h-[min(86vh,720px)] sm:rounded-card sm:origin-center admin-focus-ring",
          PANEL_MAX_WIDTH[size],
          panelMotionClass,
        ].join(" ")}
      >
        <div className="sticky top-0 z-10 shrink-0 border-b border-border bg-surface px-4 py-4 sm:px-5">
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <h2 id={titleId} className="text-lg font-semibold text-ink">
                {title}
              </h2>
              {description ? (
                <p id={descId} className="mt-1 text-admin-body text-ink-muted">
                  {description}
                </p>
              ) : null}
            </div>
            <AdminButton
              type="button"
              variant="ghost"
              size="sm"
              className="shrink-0 min-w-9 px-2"
              aria-label="Close"
              onClick={onClose}
            >
              <span aria-hidden className="text-lg leading-none">
                ×
              </span>
            </AdminButton>
          </div>
          {headerExtra ? <div className="mt-3">{headerExtra}</div> : null}
        </div>
        {children ? (
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5">
            {children}
          </div>
        ) : null}
        {footer ? (
          <div className="sticky bottom-0 z-10 flex shrink-0 flex-wrap gap-2 border-t border-border bg-surface px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom,0px))] sm:justify-end sm:px-5">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );

  return createPortal(portal, document.body);
}

export function AdminModalActions({
  onCancel,
  onConfirm,
  confirmLabel = "Confirm",
  confirmVariant = "primary" as const,
  cancelLabel = "Cancel",
  confirmDisabled,
}: {
  onCancel: () => void;
  onConfirm: () => void;
  confirmLabel?: string;
  confirmVariant?: "primary" | "danger";
  cancelLabel?: string;
  confirmDisabled?: boolean;
}) {
  return (
    <>
      <AdminButton variant="secondary" onClick={onCancel} className="flex-1 sm:flex-none">
        {cancelLabel}
      </AdminButton>
      <AdminButton
        variant={confirmVariant}
        onClick={onConfirm}
        disabled={confirmDisabled}
        className="flex-1 sm:flex-none"
      >
        {confirmLabel}
      </AdminButton>
    </>
  );
}