import { OrderValidationError } from "@/lib/ordering/pricing";
import type { CartLineInput, FulfillmentType, PaymentMethod, PlaceOrderInput } from "@/lib/ordering/types";

const FULFILLMENT: FulfillmentType[] = ["pickup", "delivery"];
const PAYMENT: PaymentMethod[] = [
  "cash_pickup",
  "card_pickup",
  "cash_delivery",
  "card_delivery",
];
const TIME_TYPE = ["asap", "scheduled"] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function optionalString(value: unknown): string | undefined {
  if (value === null || value === undefined) return undefined;
  if (typeof value !== "string") {
    throw new OrderValidationError("payload", "Ungültige Anfrage.");
  }
  return value;
}

function parseModifiers(raw: unknown): CartLineInput["modifiers"] {
  if (!Array.isArray(raw)) {
    throw new OrderValidationError("payload", "Ungültige Anfrage.");
  }
  return raw.map((entry) => {
    if (!isRecord(entry) || typeof entry.optionId !== "string") {
      throw new OrderValidationError("payload", "Ungültige Anfrage.");
    }
    return { optionId: entry.optionId };
  });
}

function parseLines(raw: unknown): CartLineInput[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new OrderValidationError("payload", "Ungültige Anfrage.");
  }
  return raw.map((line) => {
    if (!isRecord(line) || typeof line.menuItemId !== "string") {
      throw new OrderValidationError("payload", "Ungültige Anfrage.");
    }
    if (typeof line.quantity !== "number") {
      throw new OrderValidationError("payload", "Ungültige Anfrage.");
    }
    return {
      menuItemId: line.menuItemId,
      quantity: line.quantity,
      note: optionalString(line.note),
      modifiers: parseModifiers(line.modifiers ?? []),
    };
  });
}

export function parsePlaceOrderBody(raw: unknown): PlaceOrderInput {
  if (!isRecord(raw)) {
    throw new OrderValidationError("payload", "Ungültige Anfrage.");
  }

  if (
    typeof raw.fulfillmentType !== "string" ||
    !FULFILLMENT.includes(raw.fulfillmentType as FulfillmentType)
  ) {
    throw new OrderValidationError("payload", "Ungültige Anfrage.");
  }
  if (
    typeof raw.paymentMethod !== "string" ||
    !PAYMENT.includes(raw.paymentMethod as PaymentMethod)
  ) {
    throw new OrderValidationError("payload", "Ungültige Anfrage.");
  }
  if (
    typeof raw.requestedTimeType !== "string" ||
    !TIME_TYPE.includes(raw.requestedTimeType as (typeof TIME_TYPE)[number])
  ) {
    throw new OrderValidationError("payload", "Ungültige Anfrage.");
  }
  if (typeof raw.customerName !== "string" || typeof raw.customerPhone !== "string") {
    throw new OrderValidationError("payload", "Ungültige Anfrage.");
  }

  const requestedForIso = optionalString(raw.requestedForIso);
  const honeypot = optionalString(raw.honeypot);

  return {
    fulfillmentType: raw.fulfillmentType as FulfillmentType,
    paymentMethod: raw.paymentMethod as PaymentMethod,
    requestedTimeType: raw.requestedTimeType as "asap" | "scheduled",
    requestedForIso: requestedForIso ?? null,
    customerName: raw.customerName,
    customerPhone: raw.customerPhone,
    customerEmail: optionalString(raw.customerEmail) ?? null,
    customerNotes: optionalString(raw.customerNotes) ?? null,
    deliveryZoneId: optionalString(raw.deliveryZoneId) ?? null,
    deliveryStreet: optionalString(raw.deliveryStreet) ?? null,
    deliveryHouseNumber: optionalString(raw.deliveryHouseNumber) ?? null,
    deliveryPostalCode: optionalString(raw.deliveryPostalCode) ?? null,
    deliveryCity: optionalString(raw.deliveryCity) ?? null,
    deliveryFloorNotes: optionalString(raw.deliveryFloorNotes) ?? null,
    lines: parseLines(raw.lines),
    honeypot: honeypot ?? null,
  };
}