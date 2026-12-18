import type { CatalogDeliveryZone } from "@/lib/ordering/catalog";

export function normalizePostalCode(raw: string) {
  return raw.replace(/\s/g, "").trim();
}

/** Parses zone `postal_code` (comma/semicolon separated) into allowed PLZ codes. */
export function deliveryZonePostalCodes(zone: CatalogDeliveryZone): string[] {
  const raw = zone.postal_code?.trim();
  if (!raw) return [];
  return raw
    .split(/[,;]+/)
    .map((part) => normalizePostalCode(part))
    .filter(Boolean);
}

export function customerPostalMatchesZone(
  customerPostal: string,
  zone: CatalogDeliveryZone,
): boolean {
  const allowed = deliveryZonePostalCodes(zone);
  if (allowed.length === 0) return true;
  const normalized = normalizePostalCode(customerPostal);
  return allowed.some((code) => code === normalized);
}

/** First active zone whose PLZ list contains the customer's PLZ (if any list is configured). */
export function findActiveDeliveryZoneForPostal(
  zones: CatalogDeliveryZone[],
  customerPostal: string,
): CatalogDeliveryZone | null {
  const normalized = normalizePostalCode(customerPostal);
  if (!normalized) return null;
  for (const zone of zones) {
    if (!zone.is_active) continue;
    if (customerPostalMatchesZone(normalized, zone)) return zone;
  }
  return null;
}