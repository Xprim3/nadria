export type ProfileFields = {
  name: string;
  phone: string | null;
  email: string | null;
  address_line: string | null;
  postal_code: string | null;
  city: string | null;
};
export function restaurantProfile(row?: ProfileFields) {
  const defaults = {
    name: "Pizzeria Adria",
    phone: "0651 / 9664588",
    email: "pizzeria@adriatrier.de",
    addressLine: "Koblenzer Str. 1F",
    cityLine: "54293 Trier",
  };
  if (!row) return defaults;
  const addressLine = row.address_line?.trim() || "";
  const cityLine = [row.postal_code?.trim(), row.city?.trim()]
    .filter(Boolean)
    .join(" ");
  return {
    name: row.name?.replace(/[\r\n]+/g, " ").trim() || defaults.name,
    phone: row.phone?.trim() || defaults.phone,
    email: row.email?.trim() || defaults.email,
    addressLine: addressLine || cityLine ? addressLine : defaults.addressLine,
    cityLine: addressLine || cityLine ? cityLine : defaults.cityLine,
  };
}
export type RestaurantProfile = ReturnType<typeof restaurantProfile>;
