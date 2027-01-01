"use client";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { acquireBodyScrollLock } from "@/components/ordering/body-scroll-lock";
import { IconXMark } from "../icons";
import { adminDialogUnmountDelayMs } from "@/lib/admin/admin-dialog-motion";

export function AdminSheet({
  title,
  children,
  onClose,
  large = false,
  customHeader = false,
  open = true,
  variant = "panel",
  headerSlot,
  footer,
  description,
  onExitComplete,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  large?: boolean;
  customHeader?: boolean;
  open?: boolean;
  variant?: "panel" | "drawer" | "confirmation";
  headerSlot?: ReactNode;
  footer?: ReactNode;
  description?: string;
  onExitComplete?: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const unlock = useRef<(() => void) | null>(null);
  const afterExit = useRef(onExitComplete);
  useLayoutEffect(() => {
    afterExit.current = onExitComplete;
  });
  useLayoutEffect(() => {
    const dialog = ref.current!;
    return () => {
      dialog.close();
      unlock.current?.();
      unlock.current = null;
    };
  }, []);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    if (open) {
      if (!dialog.open) {
        dialog.showModal();
        unlock.current = acquireBodyScrollLock();
      }
      return;
    }
    if (!dialog.open) return;
    const timer = window.setTimeout(
      () => {
        dialog.close();
        unlock.current?.();
        unlock.current = null;
        afterExit.current?.();
      },
      adminDialogUnmountDelayMs(
        window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      ),
    );
    return () => window.clearTimeout(timer);
  }, [open]);
  useLayoutEffect(() => {
    const viewport = window.visualViewport;
    const dialog = ref.current;
    if (!open || !viewport || !dialog) return;
    const fit = () => {
      if (viewport.scale !== 1) return;
      dialog.style.setProperty("--sheet-height", viewport.height + "px");
      dialog.style.setProperty(
        "--sheet-bottom",
        Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop) +
          "px",
      );
      const field = document.activeElement;
      if (
        field instanceof HTMLElement &&
        dialog.contains(field) &&
        field.matches("input,textarea,select,[contenteditable=true]")
      ) {
        field.scrollIntoView({ block: "nearest" });
      }
    };
    fit();
    viewport.addEventListener("resize", fit);
    viewport.addEventListener("scroll", fit);
    return () => {
      viewport.removeEventListener("resize", fit);
      viewport.removeEventListener("scroll", fit);
    };
  }, [open]);
  const drawer = variant === "drawer";
  return (
    <dialog
      ref={ref}
      aria-label={title}
      data-sheet={variant}
      data-closing={!open}
      onCancel={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (open) onClose();
      }}
      onClick={(e) => {
        e.stopPropagation();
        if (e.target !== e.currentTarget || !open) return;
        const r = e.currentTarget.getBoundingClientRect();
        if (
          e.clientX < r.left ||
          e.clientX > r.right ||
          e.clientY < r.top ||
          e.clientY > r.bottom
        )
          onClose();
      }}
      className={`w-full overflow-hidden overscroll-contain bg-surface text-ink shadow-xl open:flex open:flex-col print:hidden ${large ? "sm:max-w-7xl" : drawer ? "sm:max-w-[440px]" : variant === "confirmation" ? "sm:max-w-[410px]" : "sm:max-w-lg"}`}
    >
      {headerSlot ? (
        <div className="shrink-0">{headerSlot}</div>
      ) : (
        !customHeader && (
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border bg-surface px-4 py-2">
            <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
            <AdminSheetClose
              title={variant === "panel" ? title : ""}
              onClose={onClose}
            />
          </div>
        )
      )}
      <div
        className={`admin-modal-scroll sm:flex-1 min-h-0 overflow-y-auto overscroll-contain ${drawer ? "flex-1" : "p-4 sm:p-5"} ${variant === "panel" ? "bg-background" : ""}`}
      >
        {description && (
          <p className="mb-4 text-sm text-ink-muted">{description}</p>
        )}
        {children}
      </div>
      {footer && (
        <div className="flex shrink-0 items-center justify-end gap-2 border-t border-border bg-surface px-3 py-3 pb-[max(12px,env(safe-area-inset-bottom))] sm:px-5 [&_button]:min-h-11">
          {footer}
        </div>
      )}
    </dialog>
  );
}
export function AdminSheetClose({
  title,
  onClose,
}: {
  title: string;
  onClose: () => void;
}) {
  return (
    <button
      type="button"
      className="admin-focus-ring group grid size-11 shrink-0 place-items-center rounded-full text-ink"
      aria-label={title ? "Close " + title : "Close"}
      onClick={onClose}
    >
      <IconXMark className="size-[34px] rounded-full bg-surface-muted p-2 group-hover:bg-red-50 group-hover:text-red-800" />
    </button>
  );
}
