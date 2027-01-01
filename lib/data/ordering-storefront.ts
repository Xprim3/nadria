import {
  PublicContentLoadError,
  createPublicContentCache,
} from "@/lib/data/public-content-cache";
import {
  mapMenuItemRow,
  type CatalogDeliveryZone,
  type CatalogModifierGroup,
  type CatalogMenuItem,
} from "@/lib/ordering/catalog";
import type { HoursRow } from "@/lib/ordering/hours";
import { getOpenStatus, type OpenStatusResult } from "@/lib/open-status";
import { firstRow, getSql, rowsAsArray } from "@/lib/db";
import { getGalleryImageUrl } from "@/lib/storage/public-urls";

export type OrderingSettingsPublic = {
  ordering_enabled: boolean;
  pickup_enabled: boolean;
  delivery_enabled: boolean;
  default_pickup_minutes: number;
  default_delivery_minutes: number;
  slot_interval_minutes: number;
  min_order_cents: number;
  allow_preorders: boolean;
  pause_message: string | null;
};

export type OrderingCategory = {
  id: string;
  name: string;
  description: string | null;
  sort_order: number;
  items: CatalogMenuItem[];
};

export type OrderingReservationRestaurant = {
  id: string;
  name: string;
  phone: string | null;
  address_line: string | null;
  postal_code: string | null;
  city: string | null;
  coverImageUrl: string;
};

export function mapOrderingReservationRestaurant(
  restaurant: {
    id: string;
    name: string;
    phone: string | null;
    address_line: string | null;
    postal_code: string | null;
    city: string | null;
  },
  gallery: { storage_path: string }[],
): OrderingReservationRestaurant {
  const heroPath =
    gallery.find((g) => g.storage_path.startsWith("hero/"))?.storage_path ??
    gallery.find(g=>!g.storage_path.startsWith("story/"))?.storage_path ??
    null;
  const coverImageUrl =
    getGalleryImageUrl(heroPath) ?? "/images/about1.jpeg";
  return { ...restaurant, coverImageUrl };
}

export type OrderingStorefrontPayload = {
  restaurant: OrderingReservationRestaurant;
  settings: OrderingSettingsPublic;
  hours: HoursRow[];
  openStatus: OpenStatusResult;
  deliveryZones: CatalogDeliveryZone[];
  categories: OrderingCategory[];
  telHref: string | null;
};

export async function loadOrderingOpenStatus(): Promise<OpenStatusResult> {
  try {
    const sql = getSql();
    if (!sql) return { state: "unknown" };

    const restaurant = firstRow<{ id: string }>(
      await sql`select id from restaurant limit 1`,
    );
    if (!restaurant) return { state: "unknown" };

    const hoursQ = await sql`
      select
        day_of_week, is_closed, open_time, close_time,
        second_open_time, second_close_time
      from opening_hours
      where restaurant_id = ${restaurant.id}
      order by day_of_week asc
    `;
    const hours = rowsAsArray<HoursRow>(hoursQ);
    return getOpenStatus(new Date(), hours);
  } catch {
    return { state: "unknown" };
  }
}

async function loadOrderingEnabledFlagUncached(): Promise<boolean> {
  const sql = getSql();
  if (!sql) {
    throw new PublicContentLoadError("DATABASE_URL is not configured.");
  }

  try {
    const row = firstRow<{ ordering_enabled: boolean }>(
      await sql`
        select ordering_enabled
        from ordering_settings
        join restaurant on restaurant.id = ordering_settings.restaurant_id
        limit 1
      `,
    );
    return Boolean(row?.ordering_enabled);
  } catch (error) {
    throw new PublicContentLoadError(undefined, { cause: error });
  }
}

const loadOrderingEnabledFlagCached = createPublicContentCache(
  loadOrderingEnabledFlagUncached,
  ["loadOrderingEnabledFlag"],
);

export async function loadOrderingEnabledFlag(): Promise<boolean> {
  try {
    return await loadOrderingEnabledFlagCached();
  } catch {
    return false;
  }
}

type OrderingStorefrontCached = Omit<OrderingStorefrontPayload, "openStatus">;

async function loadOrderingStorefrontUncached(): Promise<OrderingStorefrontCached | null> {
  const sql = getSql();
  if (!sql) {
    throw new PublicContentLoadError("DATABASE_URL is not configured.");
  }

  try {

    const restaurant = firstRow<{
      id: string;
      name: string;
      phone: string | null;
      address_line: string | null;
      postal_code: string | null;
      city: string | null;
    }>(
      await sql`
        select id, name, phone, address_line, postal_code, city
        from restaurant limit 1
      `,
    );
    if (!restaurant) return null;

    const rid = restaurant.id;

    const [settingsQ, hoursQ, zonesQ, catsQ, galleryQ] = await Promise.all([
      sql`
        select
          ordering_enabled, pickup_enabled, delivery_enabled,
          default_pickup_minutes, default_delivery_minutes,
          slot_interval_minutes, min_order_cents, allow_preorders, pause_message
        from ordering_settings
        where restaurant_id = ${rid}
      `,
      sql`
        select
          day_of_week, is_closed, open_time, close_time,
          second_open_time, second_close_time
        from opening_hours
        where restaurant_id = ${rid}
        order by day_of_week asc
      `,
      sql`
        select id, name, postal_code, fee_cents, min_order_cents, is_active
        from delivery_zone
        where restaurant_id = ${rid} and is_active = true
        order by sort_order asc
      `,
      sql`
        select id, name, description, sort_order
        from menu_category
        where restaurant_id = ${rid}
        order by sort_order asc
      `,
      sql`
        select storage_path
        from gallery_image
        where restaurant_id = ${rid}
        order by sort_order asc
      `,
    ]);

    const settingsRaw = firstRow<Record<string, unknown>>(settingsQ);
    const settings: OrderingSettingsPublic = settingsRaw
      ? {
          ordering_enabled: Boolean(settingsRaw.ordering_enabled),
          pickup_enabled: Boolean(settingsRaw.pickup_enabled ?? true),
          delivery_enabled: Boolean(settingsRaw.delivery_enabled ?? true),
          default_pickup_minutes: Number(settingsRaw.default_pickup_minutes ?? 20),
          default_delivery_minutes: Number(
            settingsRaw.default_delivery_minutes ?? 45,
          ),
          slot_interval_minutes: Number(settingsRaw.slot_interval_minutes ?? 15),
          min_order_cents: Number(settingsRaw.min_order_cents ?? 0),
          allow_preorders: Boolean(settingsRaw.allow_preorders),
          pause_message: (settingsRaw.pause_message as string | null) ?? null,
        }
      : {
          ordering_enabled: false,
          pickup_enabled: true,
          delivery_enabled: true,
          default_pickup_minutes: 20,
          default_delivery_minutes: 45,
          slot_interval_minutes: 15,
          min_order_cents: 0,
          allow_preorders: false,
          pause_message: null,
        };

    const hours = rowsAsArray<HoursRow>(hoursQ);

    const deliveryZones = rowsAsArray<CatalogDeliveryZone>(zonesQ).map((z) => ({
      ...z,
      fee_cents: Number(z.fee_cents),
      min_order_cents: Number(z.min_order_cents),
    }));

    const categories = rowsAsArray<{
      id: string;
      name: string;
      description: string | null;
      sort_order: number;
    }>(catsQ);

    const categoryIds = categories.map((c) => c.id);
    let itemRows: Record<string, unknown>[] = [];
    if (categoryIds.length > 0) {
      itemRows = rowsAsArray(
        await sql`
          select
            id, category_id, name, description, price_cents, image_path,
            is_available, item_number, allergens, additives, vat_rate,
            is_pickup_available, is_delivery_available
          from menu_item
          where category_id = any(${categoryIds}::uuid[])
            and is_available = true
          order by sort_order asc
        `,
      );
    }

    const itemIds = itemRows.map((r) => r.id as string);
    const linkRows =
      itemIds.length > 0
        ? rowsAsArray<{ menu_item_id: string; group_id: string; sort_order: number }>(
            await sql`
              select menu_item_id, group_id, sort_order
              from menu_item_modifier_group
              where menu_item_id = any(${itemIds}::uuid[])
              order by sort_order asc
            `,
          )
        : [];

    const groupIds = [...new Set(linkRows.map((l) => l.group_id))];
    let groupRows: Record<string, unknown>[] = [];
    let optionRows: Record<string, unknown>[] = [];
    if (groupIds.length > 0) {
      groupRows = rowsAsArray(
        await sql`
          select id, name, description, is_required, min_select, max_select, sort_order
          from modifier_group
          where id = any(${groupIds}::uuid[])
          order by sort_order asc
        `,
      );
      optionRows = rowsAsArray(
        await sql`
          select id, group_id, name, price_cents, is_available, sort_order
          from modifier_option
          where group_id = any(${groupIds}::uuid[])
          order by sort_order asc
        `,
      );
    }

    const optionsByGroup = new Map<string, CatalogModifierGroup["options"]>();
    for (const opt of optionRows) {
      const gid = opt.group_id as string;
      const list = optionsByGroup.get(gid) ?? [];
      list.push({
        id: opt.id as string,
        group_id: gid,
        name: opt.name as string,
        price_cents: Number(opt.price_cents),
        is_available: Boolean(opt.is_available),
        sort_order: Number(opt.sort_order),
      });
      optionsByGroup.set(gid, list);
    }

    const groupById = new Map<string, CatalogModifierGroup>();
    for (const g of groupRows) {
      const id = g.id as string;
      groupById.set(id, {
        id,
        name: g.name as string,
        description: (g.description as string | null) ?? null,
        is_required: Boolean(g.is_required),
        min_select: Number(g.min_select),
        max_select: Number(g.max_select),
        sort_order: Number(g.sort_order),
        options: optionsByGroup.get(id) ?? [],
      });
    }

    const groupsByItem = new Map<string, CatalogModifierGroup[]>();
    for (const link of linkRows) {
      const g = groupById.get(link.group_id);
      if (!g) continue;
      const list = groupsByItem.get(link.menu_item_id) ?? [];
      list.push(g);
      groupsByItem.set(link.menu_item_id, list);
    }

    const itemsByCategory = new Map<string, CatalogMenuItem[]>();
    for (const row of itemRows) {
      const id = row.id as string;
      const item = mapMenuItemRow(row, groupsByItem.get(id) ?? []);
      const list = itemsByCategory.get(item.category_id) ?? [];
      list.push(item);
      itemsByCategory.set(item.category_id, list);
    }

    const telHref = restaurant.phone
      ? `tel:${restaurant.phone.replace(/[\s()-]/g, "")}`
      : null;

    const galleryPaths = rowsAsArray<{ storage_path: string }>(galleryQ);

    return {
      restaurant: mapOrderingReservationRestaurant(restaurant, galleryPaths),
      settings,
      hours,
      deliveryZones,
      categories: categories.map((c) => ({
        ...c,
        items: itemsByCategory.get(c.id) ?? [],
      })),
      telHref,
    };
  } catch (error) {
    throw new PublicContentLoadError(undefined, { cause: error });
  }
}

const loadOrderingStorefrontCached = createPublicContentCache(
  loadOrderingStorefrontUncached,
  ["loadOrderingStorefront"],
);

export async function loadOrderingStorefront(): Promise<OrderingStorefrontPayload | null> {
  try {
    const data = await loadOrderingStorefrontCached();
    if (!data) return null;
    const openStatus = getOpenStatus(new Date(), data.hours);
    return { ...data, openStatus };
  } catch {
    return null;
  }
}

export async function loadOrderingCatalogForRestaurant(
  restaurantId: string,
): Promise<{
  catalog: Map<string, CatalogMenuItem>;
  deliveryZones: CatalogDeliveryZone[];
  settings: OrderingSettingsPublic;
  hours: HoursRow[];
}> {
  const sql = getSql();
  if (!sql) throw new Error("DATABASE_URL is not configured.");

  const settingsRaw = firstRow<Record<string, unknown>>(
    await sql`
      select
        ordering_enabled, pickup_enabled, delivery_enabled,
        default_pickup_minutes, default_delivery_minutes,
        slot_interval_minutes, min_order_cents, allow_preorders, pause_message
      from ordering_settings
      where restaurant_id = ${restaurantId}
    `,
  );

  const settings: OrderingSettingsPublic = {
    ordering_enabled: Boolean(settingsRaw?.ordering_enabled),
    pickup_enabled: Boolean(settingsRaw?.pickup_enabled ?? true),
    delivery_enabled: Boolean(settingsRaw?.delivery_enabled ?? true),
    default_pickup_minutes: Number(settingsRaw?.default_pickup_minutes ?? 20),
    default_delivery_minutes: Number(settingsRaw?.default_delivery_minutes ?? 45),
    slot_interval_minutes: Number(settingsRaw?.slot_interval_minutes ?? 15),
    min_order_cents: Number(settingsRaw?.min_order_cents ?? 0),
    allow_preorders: Boolean(settingsRaw?.allow_preorders),
    pause_message: (settingsRaw?.pause_message as string | null) ?? null,
  };

  const hours = rowsAsArray<HoursRow>(
    await sql`
      select
        day_of_week, is_closed, open_time, close_time,
        second_open_time, second_close_time
      from opening_hours
      where restaurant_id = ${restaurantId}
      order by day_of_week asc
    `,
  );

  const deliveryZones = rowsAsArray<CatalogDeliveryZone>(
    await sql`
      select id, name, postal_code, fee_cents, min_order_cents, is_active
      from delivery_zone
      where restaurant_id = ${restaurantId} and is_active = true
      order by sort_order asc
    `,
  ).map((z) => ({
    ...z,
    fee_cents: Number(z.fee_cents),
    min_order_cents: Number(z.min_order_cents),
  }));

  const itemRows = rowsAsArray<Record<string, unknown>>(
    await sql`
      select
        id, category_id, name, description, price_cents, image_path,
        is_available, item_number, allergens, additives, vat_rate,
        is_pickup_available, is_delivery_available
      from menu_item
      where category_id in (
        select id from menu_category where restaurant_id = ${restaurantId}
      )
        and is_available = true
    `,
  );

  const itemIds = itemRows.map((r) => r.id as string);
  const catalog = new Map<string, CatalogMenuItem>();

  if (itemIds.length === 0) {
    return { catalog, deliveryZones, settings, hours };
  }

  const linkRows = rowsAsArray<{
    menu_item_id: string;
    group_id: string;
    sort_order: number;
  }>(
    await sql`
      select menu_item_id, group_id, sort_order
      from menu_item_modifier_group
      where menu_item_id = any(${itemIds}::uuid[])
      order by sort_order asc
    `,
  );

  const groupIds = [...new Set(linkRows.map((l) => l.group_id))];
  const groupRows =
    groupIds.length > 0
      ? rowsAsArray<Record<string, unknown>>(
          await sql`
            select id, name, description, is_required, min_select, max_select, sort_order
            from modifier_group
            where id = any(${groupIds}::uuid[])
          `,
        )
      : [];
  const optionRows =
    groupIds.length > 0
      ? rowsAsArray<Record<string, unknown>>(
          await sql`
            select id, group_id, name, price_cents, is_available, sort_order
            from modifier_option
            where group_id = any(${groupIds}::uuid[])
          `,
        )
      : [];

  const optionsByGroup = new Map<string, CatalogModifierGroup["options"]>();
  for (const opt of optionRows) {
    const gid = opt.group_id as string;
    const list = optionsByGroup.get(gid) ?? [];
    list.push({
      id: opt.id as string,
      group_id: gid,
      name: opt.name as string,
      price_cents: Number(opt.price_cents),
      is_available: Boolean(opt.is_available),
      sort_order: Number(opt.sort_order),
    });
    optionsByGroup.set(gid, list);
  }

  const groupById = new Map<string, CatalogModifierGroup>();
  for (const g of groupRows) {
    const id = g.id as string;
    groupById.set(id, {
      id,
      name: g.name as string,
      description: (g.description as string | null) ?? null,
      is_required: Boolean(g.is_required),
      min_select: Number(g.min_select),
      max_select: Number(g.max_select),
      sort_order: Number(g.sort_order),
      options: optionsByGroup.get(id) ?? [],
    });
  }

  const groupsByItem = new Map<string, CatalogModifierGroup[]>();
  for (const link of linkRows) {
    const g = groupById.get(link.group_id);
    if (!g) continue;
    const list = groupsByItem.get(link.menu_item_id) ?? [];
    list.push(g);
    groupsByItem.set(link.menu_item_id, list);
  }

  for (const row of itemRows) {
    const id = row.id as string;
    catalog.set(id, mapMenuItemRow(row, groupsByItem.get(id) ?? []));
  }

  return { catalog, deliveryZones, settings, hours };
}