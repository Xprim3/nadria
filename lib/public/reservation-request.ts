/** Anchor id for the reservation form panel (modal or legacy inline). */
export const RESERVATION_FORM_ID = "reservation-form" as const;

/** Legacy section id; hash links should open the modal instead of scrolling. */
export const RESERVATION_SECTION_LEGACY_ID = "reservations" as const;

export const OPEN_RESERVATION_EVENT = "adria:open-reservation" as const;

export function openReservationModal() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(OPEN_RESERVATION_EVENT));
}

/** Opens the centered reservation modal (replaces scrolling to an inline block). */
export function scrollToReservationForm() {
  openReservationModal();
}

/** @deprecated Use {@link openReservationModal}. */
export function requestReservationModal() {
  openReservationModal();
}