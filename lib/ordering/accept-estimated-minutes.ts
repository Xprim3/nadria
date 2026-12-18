import type { FulfillmentType } from "@/lib/ordering/types";

export const FALLBACK_PICKUP_MINUTES = 20;
export const FALLBACK_DELIVERY_MINUTES = 45;

export type OrderingEtaDefaults = {
  default_pickup_minutes?: number | null;
  default_delivery_minutes?: number | null;
};

/** ETA used when admin accepts without sending estimatedMinutes. */
export function defaultAcceptEstimatedMinutes(
  fulfillment: FulfillmentType,
  settings: OrderingEtaDefaults | null | undefined,
): number {
  if (fulfillment === "delivery") {
    const fromSettings = settings?.default_delivery_minutes;
    if (
      typeof fromSettings === "number" &&
      Number.isFinite(fromSettings) &&
      fromSettings > 0
    ) {
      return Math.round(fromSettings);
    }
    return FALLBACK_DELIVERY_MINUTES;
  }
  const fromSettings = settings?.default_pickup_minutes;
  if (
    typeof fromSettings === "number" &&
    Number.isFinite(fromSettings) &&
    fromSettings > 0
  ) {
    return Math.round(fromSettings);
  }
  return FALLBACK_PICKUP_MINUTES;
}