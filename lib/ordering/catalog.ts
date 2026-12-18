import type { VatRate } from "@/lib/ordering/validation";
import { parseVatRate } from "@/lib/ordering/validation";
import { getMenuImageUrl } from "@/lib/storage/public-urls";

export type CatalogModifierOption = {
  id: string;
  group_id: string;
  name: string;
  price_cents: number;
  is_available: boolean;
  sort_order: number;
};

export type CatalogModifierGroup = {
  id: string;
  name: string;
  description: string | null;
  is_required: boolean;
  min_select: number;
  max_select: number;
  sort_order: number;
  options: CatalogModifierOption[];
};

export type CatalogMenuItem = {
  id: string;
  category_id: string;
  name: string;
  description: string | null;
  price_cents: number;
  is_available: boolean;
  item_number: string | null;
  allergens: string | null;
  additives: string | null;
  vat_rate: VatRate;
  is_pickup_available: boolean;
  is_delivery_available: boolean;
  imageUrl: string | null;
  modifierGroups: CatalogModifierGroup[];
};

export type CatalogDeliveryZone = {
  id: string;
  name: string;
  postal_code: string | null;
  fee_cents: number;
  min_order_cents: number;
  is_active: boolean;
};

export function mapMenuItemRow(
  row: Record<string, unknown>,
  groups: CatalogModifierGroup[],
): CatalogMenuItem {
  return {
    id: row.id as string,
    category_id: row.category_id as string,
    name: row.name as string,
    description: (row.description as string | null) ?? null,
    price_cents: Number(row.price_cents),
    is_available: Boolean(row.is_available),
    item_number: (row.item_number as string | null) ?? null,
    allergens: (row.allergens as string | null) ?? null,
    additives: (row.additives as string | null) ?? null,
    vat_rate: parseVatRate(Number(row.vat_rate)),
    is_pickup_available: Boolean(row.is_pickup_available ?? true),
    is_delivery_available: Boolean(row.is_delivery_available ?? true),
    imageUrl: getMenuImageUrl((row.image_path as string | null) ?? null),
    modifierGroups: groups,
  };
}