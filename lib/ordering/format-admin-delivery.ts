export type AdminDeliveryAddressFields = {
  delivery_street: string | null;
  delivery_house_number: string | null;
  delivery_postal_code: string | null;
  delivery_city: string | null;
  delivery_zone_name: string | null;
};

/** Single-line delivery address for admin order cards (drops redundant zone suffix). */
export function formatAdminDeliveryAddress(
  order: AdminDeliveryAddressFields,
): string {
  const street = `${order.delivery_street ?? ""} ${order.delivery_house_number ?? ""}`.trim();
  const cityPart =
    `${order.delivery_postal_code ?? ""} ${order.delivery_city ?? ""}`.trim();
  const zone = order.delivery_zone_name?.trim();
  const city = (order.delivery_city ?? "").trim();
  const showZone =
    zone &&
    zone.localeCompare(city, undefined, { sensitivity: "accent" }) !== 0;
  const zoneSuffix = showZone ? ` (${zone})` : "";
  return `${street}, ${cityPart}${zoneSuffix}`;
}