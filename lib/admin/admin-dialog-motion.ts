export const ADMIN_DIALOG_TRANSITION_MS = 200;

/** Duration to wait before unmounting after close, including a small buffer. */
export function adminDialogUnmountDelayMs(prefersReducedMotion: boolean): number {
  if (prefersReducedMotion) return 0;
  return ADMIN_DIALOG_TRANSITION_MS + 40;
}