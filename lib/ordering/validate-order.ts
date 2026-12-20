import type { CatalogDeliveryZone, CatalogMenuItem } from "@/lib/ordering/catalog";
import { customerPostalMatchesZone } from "@/lib/ordering/delivery-zone-postal";
import { assertOrderingAllowedNow } from "@/lib/ordering/hours";
import {
  computePriceBreakdown,
  OrderValidationError,
} from "@/lib/ordering/pricing";
import type { HoursRow } from "@/lib/ordering/hours";
import { customerPaymentStatusLabel } from "@/lib/ordering/payment-labels";
import type {
  CashPaymentMethod,
  FulfillmentType,
  OnlinePaymentMethod,
  PaymentMethod,
  PlaceOrderInput,
} from "@/lib/ordering/types";

export type OrderingSettingsGate = {
  ordering_enabled: boolean;
  pickup_enabled: boolean;
  delivery_enabled: boolean;
  min_order_cents: number;
  allow_preorders: boolean;
  slot_interval_minutes: number;
};

function normalizePhone(raw: string) {
  return raw.replace(/[\s()-]/g, "").trim();
}

function validateCashPaymentForFulfillment(
  fulfillment: FulfillmentType,
  payment: CashPaymentMethod,
) {
  if (fulfillment === "pickup" && payment !== "cash_pickup") {
    throw new OrderValidationError("payment", "Ungültige Zahlungsart.");
  }
  if (fulfillment === "delivery" && payment !== "cash_delivery") {
    throw new OrderValidationError("payment", "Ungültige Zahlungsart.");
  }
}

function validateOnlinePaymentForFulfillment(
  fulfillment: FulfillmentType,
  payment: OnlinePaymentMethod,
) {
  if (fulfillment === "pickup" && payment !== "online_pickup") {
    throw new OrderValidationError("payment", "Ungültige Zahlungsart.");
  }
  if (fulfillment === "delivery" && payment !== "online_delivery") {
    throw new OrderValidationError("payment", "Ungültige Zahlungsart.");
  }
}

export type ValidatePlaceOrderMode = "cash" | "online";

function validatePaymentForMode(
  mode: ValidatePlaceOrderMode,
  fulfillment: FulfillmentType,
  payment: PaymentMethod,
) {
  if (mode === "cash") {
    validateCashPaymentForFulfillment(fulfillment, payment as CashPaymentMethod);
    return;
  }
  validateOnlinePaymentForFulfillment(fulfillment, payment as OnlinePaymentMethod);
}

export function validatePlaceOrderInput(input: {
  body: PlaceOrderInput;
  settings: OrderingSettingsGate;
  hours: HoursRow[];
  catalog: Map<string, CatalogMenuItem>;
  deliveryZones: CatalogDeliveryZone[];
  now: Date;
  paymentMode?: ValidatePlaceOrderMode;
}) {
  const paymentMode = input.paymentMode ?? "cash";
  const { body, settings } = input;

  if (!settings.ordering_enabled) {
    throw new OrderValidationError(
      "ordering_disabled",
      "Online-Bestellungen sind derzeit nicht möglich.",
    );
  }
  if (body.honeypot?.trim()) {
    throw new OrderValidationError("spam", "Anfrage abgelehnt.");
  }

  const name = body.customerName?.trim();
  const phone = normalizePhone(body.customerPhone ?? "");
  if (!name || name.length < 2) {
    throw new OrderValidationError("customer", "Bitte gib deinen Namen an.");
  }
  if (!phone || phone.length < 6) {
    throw new OrderValidationError("customer", "Bitte gib eine Telefonnummer an.");
  }

  const fulfillment = body.fulfillmentType;
  if (fulfillment === "pickup" && !settings.pickup_enabled) {
    throw new OrderValidationError("fulfillment", "Abholung ist derzeit nicht verfügbar.");
  }
  if (fulfillment === "delivery" && !settings.delivery_enabled) {
    throw new OrderValidationError("fulfillment", "Lieferung ist derzeit nicht verfügbar.");
  }

  validatePaymentForMode(paymentMode, fulfillment, body.paymentMethod);

  let deliveryZone: CatalogDeliveryZone | null = null;
  if (fulfillment === "delivery") {
    const street = body.deliveryStreet?.trim();
    const house = body.deliveryHouseNumber?.trim();
    const plz = body.deliveryPostalCode?.trim();
    const city = body.deliveryCity?.trim();
    if (!street || !house || !plz || !city) {
      throw new OrderValidationError(
        "address",
        "Bitte gib die Lieferadresse vollständig an.",
      );
    }
    deliveryZone =
      input.deliveryZones.find((z) => z.id === body.deliveryZoneId) ?? null;
    if (!deliveryZone) {
      throw new OrderValidationError(
        "delivery_zone",
        "Bitte wähle ein gültiges Liefergebiet.",
      );
    }
    if (!customerPostalMatchesZone(plz, deliveryZone)) {
      throw new OrderValidationError(
        "delivery_zone",
        "Die Postleitzahl passt nicht zum gewählten Liefergebiet.",
      );
    }
  }

  const requestedFor =
    body.requestedTimeType === "scheduled" && body.requestedForIso
      ? new Date(body.requestedForIso)
      : null;
  if (
    body.requestedTimeType === "scheduled" &&
    (!requestedFor || Number.isNaN(requestedFor.getTime()))
  ) {
    throw new OrderValidationError("time", "Ungültiger Zeitpunkt.");
  }

  try {
    assertOrderingAllowedNow({
      at: input.now,
      hours: input.hours,
      allowPreorders: settings.allow_preorders,
      requestedTimeType: body.requestedTimeType,
      requestedFor,
      slotIntervalMinutes: settings.slot_interval_minutes,
    });
  } catch (err) {
    throw new OrderValidationError(
      "hours",
      err instanceof Error ? err.message : "Außerhalb der Öffnungszeiten.",
    );
  }

  const breakdown = computePriceBreakdown({
    lines: body.lines,
    catalog: input.catalog,
    fulfillment,
    globalMinOrderCents: settings.min_order_cents,
    deliveryZone,
  });

  if (!breakdown.minOrderMet) {
    throw new OrderValidationError(
      "min_order",
      `Mindestbestellwert: ${(breakdown.effectiveMinOrderCents / 100).toFixed(2).replace(".", ",")} €.`,
    );
  }

  const paymentDb =
    paymentMode === "online"
      ? "paypal"
      : body.paymentMethod === "cash_pickup" || body.paymentMethod === "cash_delivery"
        ? "cash"
        : "cash";

  return {
    breakdown,
    paymentDb,
    requestedFor,
    normalizedPhone: phone,
    customerName: name,
  };
}

export function mapPaymentMethodDbToDisplay(
  payment: string,
  fulfillment: FulfillmentType,
  paymentStatus?: string | null,
): string {
  return customerPaymentStatusLabel({
    payment_method: payment,
    payment_status: paymentStatus,
    fulfillment,
  });
}