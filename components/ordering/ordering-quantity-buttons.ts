/** Shared − / + quantity stepper buttons for ordering modals. */
export const ORDERING_QTY_STEPPER_BASE =
  "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-lg font-semibold leading-none transition-colors touch-manipulation";

export const ORDERING_QTY_MINUS_BTN = [
  ORDERING_QTY_STEPPER_BASE,
  "border border-stone-300 bg-white text-stone-800 shadow-xs",
  "hover:bg-stone-50 active:bg-stone-100",
  "disabled:cursor-not-allowed disabled:border-stone-200 disabled:bg-stone-100 disabled:text-stone-400 disabled:shadow-none",
].join(" ");

export const ORDERING_QTY_PLUS_BTN = [
  ORDERING_QTY_STEPPER_BASE,
  "border border-transparent bg-[#6e1919] text-white shadow-xs",
  "hover:bg-[#5c1414] active:bg-[#4e1010]",
  "disabled:cursor-not-allowed disabled:border-transparent disabled:bg-stone-200 disabled:text-stone-400 disabled:shadow-none",
].join(" ");