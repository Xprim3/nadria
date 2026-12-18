export const RESERVATION_STATUSES = [
  "pending",
  "confirmed",
  "declined",
  "cancelled",
  "completed",
] as const;

export type ReservationStatus = (typeof RESERVATION_STATUSES)[number];

export type CreateReservationInput = {
  reservationDate: string;
  reservationTime: string;
  partySize: number;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  notes?: string | null;
};

export type PublicReservationSummary = {
  reservationNumber: string;
  publicToken: string;
  status: ReservationStatus;
  reservationDate: string;
  reservationTime: string;
  partySize: number;
  customerName: string;
};