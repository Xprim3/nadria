export const ADMIN_DIALOG_TRANSITION_MS = 200;

/** Duration to wait before unmounting after close, including a small buffer. */
export function adminDialogUnmountDelayMs(prefersReducedMotion: boolean): number {
  if (prefersReducedMotion) return 0;
  return ADMIN_DIALOG_TRANSITION_MS + 40;
}

export type AdminModalVariant = "dialog" | "drawer";

export function adminModalShellLayoutClass(variant: AdminModalVariant = "dialog"): string {
  if (variant === "drawer") {
    return "fixed inset-0 flex items-stretch justify-center p-0 md:justify-end md:p-0";
  }
  return "fixed inset-0 flex items-end justify-center p-0 sm:items-center sm:p-4";
}

/** Scrollable modal body: one pan-y region for iOS Safari inside flex drawers. */
export function adminModalBodyScrollClass(): string {
  return "admin-modal-scroll min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-contain";
}

export function adminModalPanelMotionClass(
  variant: AdminModalVariant,
  visible: boolean,
): string {
  if (variant === "drawer") {
    return visible
      ? "translate-y-0 opacity-100 md:translate-y-0 md:translate-x-0 md:opacity-100"
      : "translate-y-full opacity-100 md:translate-y-0 md:translate-x-full md:opacity-100";
  }
  return visible
    ? "translate-y-0 opacity-100 sm:translate-y-0 sm:scale-100 sm:opacity-100"
    : "translate-y-full opacity-100 sm:translate-y-2 sm:scale-[0.98] sm:opacity-0";
}

const PANEL_SURFACE_BASE =
  "relative z-10 flex w-full flex-col overflow-hidden border border-border bg-surface shadow-xl motion-reduce:transition-none transition-[transform,opacity] duration-200 ease-out admin-focus-ring";

export function adminModalPanelSurfaceClass(
  variant: AdminModalVariant,
  dialogMaxWidthClass: string,
): string {
  if (variant === "drawer") {
    return [
      PANEL_SURFACE_BASE,
      "h-[100dvh] max-h-[100dvh] w-full rounded-none",
      "md:h-[100dvh] md:max-h-[100dvh] md:max-w-[440px] md:rounded-none md:rounded-l-card md:border-y md:border-l md:border-r-0 md:shadow-2xl",
    ].join(" ");
  }
  return [
    PANEL_SURFACE_BASE,
    "max-h-[min(90dvh,720px)] rounded-t-card sm:max-h-[min(86vh,720px)] sm:rounded-card sm:origin-center",
    dialogMaxWidthClass,
  ].join(" ");
}