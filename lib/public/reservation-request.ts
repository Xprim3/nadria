/** Dispatched by hero / CTAs; listened to by `ReservationDeliverySection`. */
export const OPEN_RESERVATION_EVENT = "adria:open-reservation" as const;

export function requestReservationModal() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(OPEN_RESERVATION_EVENT));
}