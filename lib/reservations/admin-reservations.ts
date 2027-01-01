import type { ReservationStatus } from "@/lib/reservations/types";

export type AdminReservationRow = {
  id: string;
  reservation_number: string;
  status: ReservationStatus;
  reservation_date: string;
  reservation_time: string;
  party_size: number;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  notes: string | null;
  admin_note: string | null;
  created_at: string;
  updated_at: string;
  version?: string;
  changes?:
    | {
        from: ReservationStatus;
        to: ReservationStatus;
        at: string;
        by: string;
      }[]
    | null;
};

export function reservationStatusLabel(status: ReservationStatus): string {
  switch (status) {
    case "pending":
      return "Pending";
    case "confirmed":
      return "Confirmed";
    case "declined":
      return "Declined";
    case "cancelled":
      return "Cancelled";
    case "completed":
      return "Completed";
    default: {
      const _exhaustive: never = status;
      return _exhaustive;
    }
  }
}
