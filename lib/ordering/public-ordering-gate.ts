export const PUBLIC_RESERVATION_DISABLED_MESSAGE =
  "Tischreservierungen sind derzeit nicht verfügbar.";

export const PUBLIC_ORDERING_DISABLED_MESSAGE =
  "Online-Bestellungen sind derzeit nicht möglich.";

/** Guests may use ordering/reservation surfaces only when enabled or as logged-in admin. */
export function isPublicOrderingGateOpen(
  orderingEnabled: boolean,
  isAdmin: boolean,
): boolean {
  return orderingEnabled || isAdmin;
}