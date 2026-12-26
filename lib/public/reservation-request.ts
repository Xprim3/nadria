/** Anchor id for the homepage inline reservation form. */
export const RESERVATION_FORM_ID = "reservation-form" as const;

/** Legacy event name; listeners should scroll to {@link RESERVATION_FORM_ID}. */
export const OPEN_RESERVATION_EVENT = "adria:open-reservation" as const;

const SCROLL_FOCUS_DELAY_MS = 450;

export function scrollToReservationForm() {
  if (typeof window === "undefined") return;
  const target = document.getElementById(RESERVATION_FORM_ID);
  target?.scrollIntoView({ behavior: "smooth", block: "start" });
  window.setTimeout(() => {
    target?.focus({ preventScroll: true });
  }, SCROLL_FOCUS_DELAY_MS);
  window.dispatchEvent(new CustomEvent(OPEN_RESERVATION_EVENT));
}

/** @deprecated Use {@link scrollToReservationForm}. */
export function requestReservationModal() {
  scrollToReservationForm();
}