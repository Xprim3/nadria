import { customerStatusLabel } from "@/lib/ordering/status";
import type { FulfillmentType, OrderStatus } from "@/lib/ordering/types";

export type MilestoneIndex = 0 | 1 | 2;

export type MilestoneStepState = "done" | "current" | "upcoming";

export const MILESTONE_COUNT = 3;

/** Three customer-facing milestones (confirmed, preparing, delivered/picked up). */
export function getMilestoneDefaultLabels(fulfillment: FulfillmentType): [
  string,
  string,
  string,
] {
  return fulfillment === "delivery"
    ? ["Bestätigt", "Zubereitung", "Geliefert"]
    : ["Bestätigt", "Zubereitung", "Abgeholt"];
}

export function isTerminalOrderStatus(status: OrderStatus): boolean {
  return status === "completed" || status === "cancelled";
}

export function isActiveOrderStatus(status: OrderStatus): boolean {
  return !isTerminalOrderStatus(status);
}

export function milestoneState(
  milestone: MilestoneIndex,
  status: OrderStatus,
  fulfillment: FulfillmentType,
): MilestoneStepState {
  if (status === "cancelled") return "upcoming";
  if (status === "completed") return "done";

  if (milestone === 0) {
    if (status === "pending") return "current";
    return "done";
  }

  if (milestone === 1) {
    if (status === "pending" || status === "confirmed") return "upcoming";
    if (status === "preparing") return "current";
    if (status === "ready" && fulfillment === "delivery") return "current";
    return "done";
  }

  if (status === "ready" && fulfillment === "pickup") return "current";
  if (status === "out_for_delivery") return "current";
  return "upcoming";
}

export function milestoneLabel(
  milestone: MilestoneIndex,
  status: OrderStatus,
  fulfillment: FulfillmentType,
): string {
  const [l0, l1, lFinal] = getMilestoneDefaultLabels(fulfillment);
  if (milestone === 0) return l0;
  if (milestone === 1) return l1;
  if (status === "out_for_delivery") return "Unterwegs";
  if (status === "ready" && fulfillment === "pickup") return "Bereit";
  return lFinal;
}

/** Horizontal connector after a milestone is filled when that milestone is done. */
export function isConnectorAfterMilestoneDone(
  milestone: MilestoneIndex,
  status: OrderStatus,
  fulfillment: FulfillmentType,
): boolean {
  return milestoneState(milestone, status, fulfillment) === "done";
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
      return "Das Restaurant prüft deine Bestellung gleich.";
    case "confirmed":
      return "Die Küche startet in Kürze.";
    case "preparing":
      return "Unsere Küche bereitet deine Gerichte frisch zu.";
    case "ready":
      return fulfillment === "delivery"
        ? "Gleich geht deine Bestellung auf den Weg."
        : "Komm vorbei und hol sie an der Theke ab.";
    case "out_for_delivery":
      return "Halte dein Telefon bereit für den Fahrer.";
    case "completed":
      return "Wir hoffen, es hat geschmeckt!";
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