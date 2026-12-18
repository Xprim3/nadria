import { ReservationValidationError } from "@/lib/reservations/errors";
import type { CreateReservationInput } from "@/lib/reservations/types";

export function parseCreateReservationBody(raw: unknown): CreateReservationInput {
  if (!raw || typeof raw !== "object") {
    throw new ReservationValidationError("body", "Ungültige Anfrage.");
  }
  const o = raw as Record<string, unknown>;
  return {
    reservationDate: String(o.reservationDate ?? ""),
    reservationTime: String(o.reservationTime ?? ""),
    partySize: Number(o.partySize),
    customerName: String(o.customerName ?? ""),
    customerPhone: String(o.customerPhone ?? ""),
    customerEmail:
      o.customerEmail != null ? String(o.customerEmail) : undefined,
    notes: o.notes != null ? String(o.notes) : undefined,
  };
}