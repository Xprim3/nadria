import { customerStatusLabel } from "@/lib/ordering/status";
import type { FulfillmentType, OrderStatus } from "@/lib/ordering/types";

export type TrackingStepId = Exclude<OrderStatus, "cancelled">;

export type TrackingStep = {
  id: TrackingStepId;
  label: string;
};

const PICKUP_STEPS: TrackingStep[] = [
  { id: "pending", label: "Eingegangen" },
  { id: "confirmed", label: "Bestätigt" },
  { id: "preparing", label: "Zubereitung" },
  { id: "ready", label: "Abholbereit" },
  { id: "completed", label: "Erledigt" },
];

const DELIVERY_STEPS: TrackingStep[] = [
  { id: "pending", label: "Eingegangen" },
  { id: "confirmed", label: "Bestätigt" },
  { id: "preparing", label: "Zubereitung" },
  { id: "ready", label: "Fertig gepackt" },
  { id: "out_for_delivery", label: "Unterwegs" },
  { id: "completed", label: "Geliefert" },
];

export function getTrackingSteps(fulfillment: FulfillmentType): TrackingStep[] {
  return fulfillment === "delivery" ? DELIVERY_STEPS : PICKUP_STEPS;
}

export function isTerminalOrderStatus(status: OrderStatus): boolean {
  return status === "completed" || status === "cancelled";
}

export function isActiveOrderStatus(status: OrderStatus): boolean {
  return !isTerminalOrderStatus(status);
}

/**
 * Index of the step that best represents the current status (-1 when cancelled).
 * Completed maps to the last step index.
 */
export function getActiveStepIndex(
  status: OrderStatus,
  fulfillment: FulfillmentType,
): number {
  if (status === "cancelled") return -1;
  const steps = getTrackingSteps(fulfillment);
  const idx = steps.findIndex((s) => s.id === status);
  if (idx >= 0) return idx;
  if (status === "completed") return steps.length - 1;
  return 0;
}

export function stepStateAtIndex(
  stepIndex: number,
  activeIndex: number,
): "done" | "current" | "upcoming" {
  if (activeIndex < 0) return "upcoming";
  if (stepIndex < activeIndex) return "done";
  if (stepIndex === activeIndex) return "current";
  return "upcoming";
}

export function statusHeadline(
  status: OrderStatus,
  fulfillment: FulfillmentType,
): string {
  switch (status) {
    case "pending":
      return "Deine Bestellung ist eingegangen";
    case "confirmed":
      return "Wir haben deine Bestellung bestätigt";
    case "preparing":
      return "Dein Essen wird zubereitet";
    case "ready":
      return fulfillment === "delivery"
        ? "Alles fertig für die Lieferung"
        : "Deine Bestellung kann abgeholt werden";
    case "out_for_delivery":
      return "Der Fahrer ist unterwegs";
    case "completed":
      return fulfillment === "delivery"
        ? "Guten Appetit!"
        : "Danke für deinen Besuch!";
    case "cancelled":
      return "Bestellung storniert";
    default: {
      const _exhaustive: never = status;
      return _exhaustive;
    }
  }
}

export function statusSubtext(
  status: OrderStatus,
  fulfillment: FulfillmentType,
): string {
  switch (status) {
    case "pending":
      return "Das Restaurant prüft deine Bestellung gleich. Du musst nichts weiter tun.";
    case "confirmed":
      return "Die Küche startet in Kürze. Wir melden uns hier, sobald es weitergeht.";
    case "preparing":
      return "Unsere Küche bereitet deine Gerichte frisch zu. Einen Moment Geduld.";
    case "ready":
      return fulfillment === "delivery"
        ? "Gleich geht deine Bestellung auf den Weg zu dir."
        : "Komm vorbei und hol sie an der Theke ab.";
    case "out_for_delivery":
      return "Halte dein Telefon bereit, falls der Fahrer dich erreichen möchte.";
    case "completed":
      return "Wir hoffen, es hat geschmeckt. Bis zum nächsten Mal!";
    case "cancelled":
      return "Leider konnten wir diese Bestellung nicht annehmen.";
    default: {
      const _exhaustive: never = status;
      return _exhaustive;
    }
  }
}

export function isCelebratoryStatus(status: OrderStatus): boolean {
  return status === "ready" || status === "out_for_delivery" || status === "completed";
}

export function statusUpdateAnnouncement(
  status: OrderStatus,
  fulfillment: FulfillmentType,
): string {
  return `Neuer Status: ${customerStatusLabel(status, fulfillment)}`;
}

export function trackingDocumentTitle(
  orderNumber: string,
  status: OrderStatus,
  fulfillment: FulfillmentType,
): string {
  const label = customerStatusLabel(status, fulfillment);
  return `${label} · ${orderNumber}`;
}

export function formatRequestedTimeDe(
  requestedTimeType: string,
  requestedForIso: string | null,
): string | null {
  if (requestedTimeType === "asap") {
    return "So schnell wie möglich";
  }
  if (!requestedForIso) return null;
  try {
    const d = new Date(requestedForIso);
    return new Intl.DateTimeFormat("de-DE", {
      weekday: "short",
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(d);
  } catch {
    return null;
  }
}

export function formatDeliveryAddress(parts: {
  street: string | null;
  houseNumber: string | null;
  postalCode: string | null;
  city: string | null;
  floorNotes: string | null;
}): string | null {
  const line1 = [parts.street, parts.houseNumber].filter(Boolean).join(" ");
  const line2 = [parts.postalCode, parts.city].filter(Boolean).join(" ");
  const lines = [line1, line2].filter((l) => l.length > 0);
  if (lines.length === 0) return null;
  if (parts.floorNotes?.trim()) {
    lines.push(parts.floorNotes.trim());
  }
  return lines.join(", ");
}