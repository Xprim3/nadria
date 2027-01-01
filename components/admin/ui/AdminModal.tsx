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
import { AdminSheetClose } from "./AdminSheet";
import { AdminButton } from "@/components/admin/ui/AdminButton";
import {
  adminDialogUnmountDelayMs,
  adminModalBodyScrollClass,
  adminModalPanelMotionClass,
  adminModalPanelSurfaceClass,
  adminModalShellLayoutClass,
  type AdminModalVariant,
} from "@/lib/admin/admin-dialog-motion";

export type { AdminModalVariant };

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
  headerSlot,
  layer = "base",
  disableEscapeClose = false,
  variant = "dialog",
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
  headerSlot?: ReactNode;
  layer?: AdminModalLayer;
  disableEscapeClose?: boolean;
  variant?: AdminModalVariant;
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

  const panelMotionClass = adminModalPanelMotionClass(variant, visible);
  const panelSurfaceClass = adminModalPanelSurfaceClass(variant, PANEL_MAX_WIDTH[size]);

  const portal = (
    <div
      className={[adminModalShellLayoutClass(variant), LAYER_Z_CLASS[layer]].join(" ")}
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
        className={[panelSurfaceClass, panelMotionClass].join(" ")}
      >
        {headerSlot ? (
          <div
            className={[
              "z-10 shrink-0 bg-surface",
              variant === "drawer"
                ? "pt-[max(0.75rem,env(safe-area-inset-top,0px))]"
                : "sticky top-0",
            ].join(" ")}
          >
            {headerSlot}
          </div>
        ) : (
          <div
            className={[
              "sticky top-0 z-10 shrink-0 border-b border-border bg-surface px-4 py-4 sm:px-5",
              variant === "drawer" ? "md:py-3.5" : "",
            ].join(" ")}
          >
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
              {layer === "stacked" ? <AdminSheetClose title="" onClose={onClose} /> : (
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
              </AdminButton>)}
            </div>
            {headerExtra ? <div className="mt-3">{headerExtra}</div> : null}
          </div>
        )}
        {children ? (
          <div
            className={[
              adminModalBodyScrollClass(),
              headerSlot ? "" : "px-4 py-4 sm:px-5",
            ].join(" ")}
          >
            {children}
          </div>
        ) : null}
        {footer ? (
          <div
            className={[
              "z-10 shrink-0 border-t border-border bg-surface px-4 py-4 sm:px-5",
              variant === "drawer"
                ? "flex flex-col gap-3 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] shadow-[0_-8px_24px_-12px] shadow-ink/10"
                : "sticky bottom-0 flex flex-wrap gap-2 pb-[max(1rem,env(safe-area-inset-bottom,0px))] sm:justify-end",
            ].join(" ")}
          >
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