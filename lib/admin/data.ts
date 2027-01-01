import { cache } from "react";
import { redirect } from "next/navigation";
import { isAdminUserAllowed } from "@/lib/auth/admin-allowlist";
import { resolveAdminSessionUser } from "@/lib/auth/admin-session";
import { auth } from "@/lib/auth/server";
import { firstRow, requireSql, rowsAsArray } from "@/lib/db";
import { normalizeNoticeKind } from "@/lib/notice";
import { loadGoogleReviewSettingsInput } from "@/lib/data/google-review-settings";
import {
  resolveGoogleReviewSummary,
  type ResolvedGoogleReviewSummary,
} from "@/lib/public/google-reviews";
import { getGalleryImageUrl, getMenuImageUrl } from "@/lib/storage/public-urls";
import { countPendingOrdersForAdminAlert } from "@/lib/ordering/admin-pending-count";

export type Restaurant = {
  id: string;
  name: string;
  tagline: string | null;
  story: string | null;
  phone: string | null;
  email: string | null;
  address_line: string | null;
  city: string | null;
  postal_code: string | null;
  country: string | null;
  maps_url: string | null;
  social_instagram: string | null;
  social_facebook: string | null;
  impressum_content: string | null;
  datenschutz_content: string | null;
  agb_content: string | null;
  show_notices: boolean;
  show_daily_menu: boolean;
  about_image_path: string | null;
  about_detail_image_path: string | null;
  aboutImageUrl: string | null;
  aboutDetailImageUrl: string | null;
  promo_modal_enabled: boolean;
  promo_modal_image_path: string | null;
  promo_modal_link_url: string | null;
  promoModalImageUrl: string | null;
};

export type Category = {
  id: string;
  restaurant_id: string;
  name: string;
  description: string | null;
  sort_order: number;
};

export type MenuItem = {
  id: string;
  category_id: string;
  name: string;
  description: string | null;
  price_cents: number;
  image_path: string | null;
  is_available: boolean;
  is_featured: boolean;
  sort_order: number;
  item_number: string | null;
  allergens: string | null;
  additives: string | null;
  vat_rate: number;
  is_pickup_available: boolean;
  is_delivery_available: boolean;
};

export type ModifierOption = {
  id: string;
  group_id: string;
  name: string;
  price_cents: number;
  is_available: boolean;
  sort_order: number;
};

export type ModifierGroup = {
  id: string;
  restaurant_id: string;
  name: string;
  description: string | null;
  is_required: boolean;
  min_select: number;
  max_select: number;
  sort_order: number;
  options: ModifierOption[];
};

export type DeliveryZone = {
  id: string;
  restaurant_id: string;
  name: string;
  postal_code: string | null;
  fee_cents: number;
  min_order_cents: number;
  is_active: boolean;
  sort_order: number;
};

export type OrderingSettings = {
  restaurant_id: string;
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

export type MenuItemWithCategory = MenuItem & {
  categoryName: string;
  imageUrl: string | null;
};

export type OpeningHour = {
  id: string;
  restaurant_id: string;
  day_of_week: number;
  open_time: string | null;
  close_time: string | null;
  second_open_time: string | null;
  second_close_time: string | null;
  is_closed: boolean;
};

export type Notice = {
  id: string;
  restaurant_id: string;
  title: string;
  body: string | null;
  starts_on: string | null;
  ends_on: string | null;
  is_active: boolean;
  kind: string;
  image_path: string | null;
  imageUrl: string | null;
};

export type GalleryImage = {
  id: string;
  restaurant_id: string;
  storage_path: string;
  caption: string | null;
  sort_order: number;
  imageUrl: string | null;
};

export type Review = {
  id: string;
  restaurant_id: string;
  quote: string;
  name: string;
  detail: string | null;
  is_active: boolean;
  sort_order: number;
};

export type PromoPoster = {
  id: string;
  restaurant_id: string;
  storage_path: string;
  link_url: string | null;
  is_active: boolean;
  imageUrl: string | null;
};

function withRestaurantUrls(data: Record<string, unknown>): Restaurant {
  const restaurant = {
    ...data,
    show_notices: Boolean(data.show_notices ?? true),
    show_daily_menu: Boolean(data.show_daily_menu ?? false),
    about_image_path: (data.about_image_path as string | null) ?? null,
    about_detail_image_path:
      (data.about_detail_image_path as string | null) ?? null,
    promo_modal_enabled: Boolean(data.promo_modal_enabled ?? false),
    promo_modal_image_path:
      (data.promo_modal_image_path as string | null) ?? null,
    promo_modal_link_url: (data.promo_modal_link_url as string | null) ?? null,
  } as Omit<
    Restaurant,
    "aboutImageUrl" | "aboutDetailImageUrl" | "promoModalImageUrl"
  >;

  return {
    ...restaurant,
    aboutImageUrl: getGalleryImageUrl(restaurant.about_image_path),
    aboutDetailImageUrl: getGalleryImageUrl(restaurant.about_detail_image_path),
    promoModalImageUrl: getGalleryImageUrl(restaurant.promo_modal_image_path),
  };
}

export async function getAdminClient() {
  if (!auth) {
    redirect("/admin/login");
  }
  const user = await resolveAdminSessionUser();
  if (!user || !isAdminUserAllowed(user)) {
    redirect("/admin/login");
  }
  return { user };
}

export const getRestaurant = cache(async function getRestaurant() {
  await getAdminClient();
  const sql = requireSql();

  const rows = await sql`
    select
      id, name, tagline, story, phone, email, address_line, city, postal_code,
      country, maps_url, social_instagram, social_facebook, impressum_content,
      datenschutz_content, agb_content, show_notices, show_daily_menu,
      about_image_path, about_detail_image_path,
      promo_modal_enabled, promo_modal_image_path, promo_modal_link_url
    from restaurant
    limit 1
  `;

  const existing = firstRow<Record<string, unknown>>(rows);
  if (existing) {
    return withRestaurantUrls(existing);
  }

  const created = await sql`
    insert into restaurant (name, country)
    values ('Restaurant', 'Germany')
    returning
      id, name, tagline, story, phone, email, address_line, city, postal_code,
      country, maps_url, social_instagram, social_facebook, impressum_content,
      datenschutz_content, agb_content, show_notices, show_daily_menu,
      about_image_path, about_detail_image_path,
      promo_modal_enabled, promo_modal_image_path, promo_modal_link_url
  `;

  return withRestaurantUrls(
    firstRow<Record<string, unknown>>(created) ?? {},
  );
});

export async function getCategories() {
  const restaurant = await getRestaurant();
  const sql = requireSql();
  const rows = await sql`
    select id, restaurant_id, name, description, sort_order
    from menu_category
    where restaurant_id = ${restaurant.id}
    order by sort_order asc, name asc
  `;
  return rowsAsArray<Category>(rows);
}

export async function getMenuItems() {
  const categories = await getCategories();
  const categoryIds = categories.map((category) => category.id);
  if (categoryIds.length === 0) return { categories, items: [] as MenuItemWithCategory[] };

  const sql = requireSql();
  const rows = await sql`
    select
      id, category_id, name, description, price_cents, image_path,
      is_available, is_featured, sort_order, item_number, allergens, additives,
      vat_rate, is_pickup_available, is_delivery_available
    from menu_item
    where category_id = any(${categoryIds}::uuid[])
    order by sort_order asc, name asc
  `;

  const categoryName = new Map(categories.map((c) => [c.id, c.name]));
  const items = rowsAsArray<MenuItem>(rows).map((item) => ({
    ...item,
    categoryName: categoryName.get(item.category_id) ?? "Uncategorized",
    imageUrl: getMenuImageUrl(item.image_path),
  }));

  return { categories, items };
}

export async function getModifierGroups() {
  const restaurant = await getRestaurant();
  const sql = requireSql();
  const groups = rowsAsArray<
    Omit<ModifierGroup, "options">
  >(
    await sql`
      select
        id, restaurant_id, name, description, is_required, min_select,
        max_select, sort_order
      from modifier_group
      where restaurant_id = ${restaurant.id}
      order by sort_order asc, name asc
    `,
  );

  if (groups.length === 0) return [];

  const groupIds = groups.map((g) => g.id);
  const options = rowsAsArray<ModifierOption>(
    await sql`
      select id, group_id, name, price_cents, is_available, sort_order
      from modifier_option
      where group_id = any(${groupIds}::uuid[])
      order by sort_order asc, name asc
    `,
  );

  const optionsByGroup = new Map<string, ModifierOption[]>();
  for (const option of options) {
    const list = optionsByGroup.get(option.group_id) ?? [];
    list.push(option);
    optionsByGroup.set(option.group_id, list);
  }

  return groups.map((group) => ({
    ...group,
    options: optionsByGroup.get(group.id) ?? [],
  }));
}

export async function getMenuItemModifierMap() {
  const { items } = await getMenuItems();
  const itemIds = items.map((item) => item.id);
  if (itemIds.length === 0) return new Map<string, string[]>();

  const sql = requireSql();
  const rows = rowsAsArray<{ menu_item_id: string; group_id: string }>(
    await sql`
      select menu_item_id, group_id
      from menu_item_modifier_group
      where menu_item_id = any(${itemIds}::uuid[])
      order by sort_order asc
    `,
  );

  const map = new Map<string, string[]>();
  for (const row of rows) {
    const list = map.get(row.menu_item_id) ?? [];
    list.push(row.group_id);
    map.set(row.menu_item_id, list);
  }
  return map;
}

export async function getDeliveryZones() {
  const restaurant = await getRestaurant();
  const sql = requireSql();
  const rows = await sql`
    select
      id, restaurant_id, name, postal_code, fee_cents, min_order_cents,
      is_active, sort_order
    from delivery_zone
    where restaurant_id = ${restaurant.id}
    order by sort_order asc, name asc
  `;
  return rowsAsArray<DeliveryZone>(rows);
}

const defaultOrderingSettings = (
  restaurantId: string,
): OrderingSettings => ({
  restaurant_id: restaurantId,
  ordering_enabled: false,
  pickup_enabled: true,
  delivery_enabled: true,
  default_pickup_minutes: 20,
  default_delivery_minutes: 45,
  slot_interval_minutes: 15,
  min_order_cents: 0,
  allow_preorders: false,
  pause_message: null,
});

export async function getOrderingSettings() {
  const restaurant = await getRestaurant();
  const sql = requireSql();
  const rows = await sql`
    select
      restaurant_id, ordering_enabled, pickup_enabled, delivery_enabled,
      default_pickup_minutes, default_delivery_minutes, slot_interval_minutes,
      min_order_cents, allow_preorders, pause_message
    from ordering_settings
    where restaurant_id = ${restaurant.id}
    limit 1
  `;
  const row = firstRow<OrderingSettings>(rows);
  return row ?? defaultOrderingSettings(restaurant.id);
}

export async function getOpeningHours() {
  const restaurant = await getRestaurant();
  const sql = requireSql();
  const rows = await sql`
    select
      id, restaurant_id, day_of_week, open_time, close_time,
      second_open_time, second_close_time, is_closed
    from opening_hours
    where restaurant_id = ${restaurant.id}
    order by day_of_week asc
  `;
  return { restaurant, hours: rowsAsArray<OpeningHour>(rows) };
}

export async function getNotices(context?: Pick<Restaurant,"id">) {
  const restaurant = context ?? await getRestaurant();
  const sql = requireSql();
  const rows = await sql`
    select id, restaurant_id, title, body, starts_on, ends_on, is_active, kind, image_path
    from notice
    where restaurant_id = ${restaurant.id}
    order by created_at desc
  `;
  return rowsAsArray<Omit<Notice, "imageUrl">>(rows).map((notice) => ({
    ...notice,
    kind: normalizeNoticeKind(notice.kind),
    imageUrl: getGalleryImageUrl(notice.image_path),
  }));
}

export async function getGalleryImages() {
  const restaurant = await getRestaurant();
  const sql = requireSql();
  const rows = await sql`
    select id, restaurant_id, storage_path, caption, sort_order
    from gallery_image
    where restaurant_id = ${restaurant.id}
    order by sort_order asc, created_at desc, id asc
  `;
  return rowsAsArray<Omit<GalleryImage, "imageUrl">>(rows).map((image) => ({
    ...image,
    imageUrl: getGalleryImageUrl(image.storage_path),
  }));
}

export async function getPromoPosters(context?: Pick<Restaurant,"id">) {
  const restaurant = context ?? await getRestaurant();
  const sql = requireSql();
  const rows = await sql`
    select id, restaurant_id, storage_path, link_url, is_active
    from promo_poster
    where restaurant_id = ${restaurant.id}
    order by created_at desc
  `;
  return rowsAsArray<Omit<PromoPoster, "imageUrl">>(rows).map((poster) => ({
    ...poster,
    imageUrl: getGalleryImageUrl(poster.storage_path),
  }));
}

export async function getReviews() {
  const restaurant = await getRestaurant();
  const sql = requireSql();
  const rows = await sql`
    select id, restaurant_id, quote, name, detail, is_active, sort_order
    from review
    where restaurant_id = ${restaurant.id}
    order by sort_order asc, created_at desc
  `;
  return rowsAsArray<Review>(rows);
}

export type GoogleReviewAdminSettings = {
  summary: ResolvedGoogleReviewSummary;
  google_rating: string;
  google_review_count: string;
  google_listing_url: string;
  google_write_review_url: string;
};

export async function getGoogleReviewAdminSettings(): Promise<GoogleReviewAdminSettings> {
  const restaurant = await getRestaurant();
  const sql = requireSql();
  const input = await loadGoogleReviewSettingsInput(sql, restaurant.id);
  const summary = resolveGoogleReviewSummary({
    ...input,
    maps_url: restaurant.maps_url,
  });

  const ratingDb = input.google_rating;
  const countDb = input.google_review_count;

  return {
    summary,
    google_rating:
      ratingDb === null || ratingDb === undefined || ratingDb === ""
        ? String(summary.rating)
        : String(ratingDb).replace(",", "."),
    google_review_count:
      countDb === null || countDb === undefined
        ? String(summary.reviewCount)
        : String(countDb),
    google_listing_url: input.google_listing_url?.trim() ?? "",
    google_write_review_url: input.google_write_review_url?.trim() ?? "",
  };
}

export async function getDashboardData() {
  const { user } = await getAdminClient();
  const restaurant = await getRestaurant();
  const sql = requireSql();

  const [
    notices,
    gallery,
    hours,
    reviews,
    zones,
    orderingSettings,
    menuStats,
    opsCounts,
  ] = await Promise.all([
    getNotices(),
    getGalleryImages(),
    getOpeningHours(),
    getReviews(),
    getDeliveryZones(),
    getOrderingSettings(),
    (async () => {
      const categories = await getCategories();
      const categoryIds = categories.map((c) => c.id);
      if (categoryIds.length === 0) {
        return { menuItems: 0 };
      }
      const row = firstRow<{ c: number }>(
        await sql`
          select count(*)::int as c
          from menu_item
          where category_id = any(${categoryIds}::uuid[])
        `,
      );
      return { menuItems: row?.c ?? 0 };
    })(),
    (async () => {
      const [pendingOrders, pendingReservations, todayRow] = await Promise.all([
        countPendingOrdersForAdminAlert(sql, restaurant.id),
        firstRow<{ c: number }>(
          await sql`
            select count(*)::int as c
            from table_reservation
            where restaurant_id = ${restaurant.id}
              and status = 'pending'
          `,
        ),
        firstRow<{ order_count: number; revenue_cents: number }>(
          await sql`
            select
              count(*)::int as order_count,
              coalesce(sum(total_cents), 0)::int as revenue_cents
            from customer_order
            where restaurant_id = ${restaurant.id}
              and status not in ('cancelled')
              and created_at >= (now() at time zone 'Europe/Berlin')::date
                at time zone 'Europe/Berlin'
          `,
        ),
      ]);
      return {
        pendingOrders,
        pendingReservations: pendingReservations?.c ?? 0,
        todayOrders: todayRow?.order_count ?? 0,
        todayRevenueCents: todayRow?.revenue_cents ?? 0,
      };
    })(),
  ]);

  const activeNotices = notices.filter((notice) => notice.is_active).length;
  const missingHours = Math.max(0, 7 - hours.hours.length);
  const activeDeliveryZones = zones.filter((z) => z.is_active).length;

  const [recentOrders, recentReservations] = await Promise.all([
    rowsAsArray<{
      id: string;
      order_number: string;
      status: string;
      customer_name: string;
      total_cents: number;
      created_at: string;
    }>(
      await sql`
        select id, order_number, status, customer_name, total_cents, created_at
        from customer_order
        where restaurant_id = ${restaurant.id}
        order by created_at desc
        limit 8
      `,
    ),
    rowsAsArray<{
      id: string;
      reservation_number: string;
      status: string;
      customer_name: string;
      reservation_date: string;
      reservation_time: string;
      party_size: number;
    }>(
      await sql`
        select id, reservation_number, status, customer_name, reservation_date, reservation_time, party_size
        from table_reservation
        where restaurant_id = ${restaurant.id}
        order by created_at desc
        limit 8
      `,
    ),
  ]);

  return {
    restaurant,
    user,
    orderingSettings,
    stats: {
      activeNotices,
      galleryImages: gallery.length,
      missingHours,
      reviews: reviews.length,
      menuItems: menuStats.menuItems,
      activeDeliveryZones,
      ...opsCounts,
    },
    recentOrders,
    recentReservations,
    databaseReady: Boolean(process.env.DATABASE_URL),
  };
}

export type DashboardRecentOrder = Awaited<
  ReturnType<typeof getDashboardData>
>["recentOrders"][number];

export type DashboardRecentReservation = Awaited<
  ReturnType<typeof getDashboardData>
>["recentReservations"][number];