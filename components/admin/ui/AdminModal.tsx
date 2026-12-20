"use client";

import type { ReactNode } from "react";
import { useEffect, useId, useRef } from "react";
import { AdminButton } from "@/components/admin/ui/AdminButton";

export function AdminModal({
  open,
  title,
  description,
  children,
  onClose,
  footer,
}: {
  open: boolean;
  title: string;
  description?: string;
  children?: ReactNode;
  onClose: () => void;
  footer?: ReactNode;
}) {
  const titleId = useId();
  const descId = useId();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const prev = document.activeElement as HTMLElement | null;
    queueMicrotask(() => panelRef.current?.focus());
    return () => {
      window.removeEventListener("keydown", onKey);
      prev?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4">
      <button
        type="button"
        className="absolute inset-0 bg-ink/40"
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
        className="relative z-10 flex max-h-[min(90dvh,640px)] w-full max-w-lg flex-col overflow-hidden rounded-t-card border border-border bg-surface shadow-xl sm:rounded-card admin-focus-ring"
      >
        <div className="border-b border-border px-4 py-4 sm:px-5">
          <h2 id={titleId} className="text-lg font-semibold text-ink">
            {title}
          </h2>
          {description ? (
            <p id={descId} className="mt-1 text-admin-body text-ink-muted">
              {description}
            </p>
          ) : null}
        </div>
        {children ? (
          <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-5">
            {children}
          </div>
        ) : null}
        {footer ? (
          <div className="flex flex-wrap gap-2 border-t border-border px-4 py-4 sm:justify-end sm:px-5">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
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