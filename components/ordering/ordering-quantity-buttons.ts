/** Shared − / + quantity stepper buttons for ordering modals. */
export const ORDERING_QTY_STEPPER_BASE =
  "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-lg font-semibold leading-none transition-colors touch-manipulation";

export const ORDERING_QTY_MINUS_BTN = [
  ORDERING_QTY_STEPPER_BASE,
  "border border-border bg-surface text-ink shadow-xs",
  "hover:bg-surface-muted active:bg-surface-muted",
  "disabled:cursor-not-allowed disabled:border-border disabled:bg-surface-muted disabled:text-ink-subtle disabled:shadow-none",
].join(" ");

export const ORDERING_QTY_PLUS_BTN = [
  ORDERING_QTY_STEPPER_BASE,
  "border border-transparent bg-brand-wine-hover text-surface shadow-xs",
  "hover:bg-brand-wine-deep active:bg-brand-wine-deep",
  "disabled:cursor-not-allowed disabled:border-transparent disabled:bg-surface-muted disabled:text-ink-subtle disabled:shadow-none",
].join(" ");