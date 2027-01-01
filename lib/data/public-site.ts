import {
  PublicContentLoadError,
  createPublicContentCache,
} from "@/lib/data/public-content-cache";
import { formatOpeningHoursLine, weekdayLabel } from "@/lib/format";
import { getOpenStatus, type OpenStatusResult } from "@/lib/open-status";
import type { PublicPromoPoster } from "@/lib/promo";
import { firstRow, getSql, rowsAsArray } from "@/lib/db";
import { isStripNoticeKind, normalizeNoticeKind } from "@/lib/notice";
import { loadGoogleReviewSummary } from "@/lib/data/google-review-settings";
import { resolvePublicReviews } from "@/lib/public/adria-google-reviews";
import type { ResolvedGoogleReviewSummary } from "@/lib/public/google-reviews";
import { getGalleryImageUrl, getMenuImageUrl } from "@/lib/storage/public-urls";

export type RestaurantRow = {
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
  latitude: number | null;
  longitude: number | null;
  maps_url: string | null;
  social_instagram: string | null;
  social_facebook: string | null;
  impressum_content: string | null;
  datenschutz_content: string | null;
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

export type MenuCategoryRow = {
  id: string;
  name: string;
  description: string | null;
  sort_order: number;
};

export type MenuItemRow = {
  id: string;
  category_id: string;
  name: string;
  description: string | null;
  price_cents: number;
  image_path: string | null;
  is_available: boolean;
  is_featured: boolean;
  sort_order: number;
};

export type HoursRow = {
  day_of_week: number;
  is_closed: boolean;
  open_time: string | null;
  close_time: string | null;
  second_open_time: string | null;
  second_close_time: string | null;
};

export type NoticeRow = {
  id: string;
  title: string;
  body: string | null;
  starts_on: string | null;
  ends_on: string | null;
  is_active: boolean;
  kind: string;
  image_path: string | null;
  imageUrl: string | null;
};

export type GalleryImageRow = {
  id: string;
  storage_path: string;
  caption: string | null;
  sort_order: number;
};

export type ReviewRow = {
  id: string;
  quote: string;
  name: string;
  detail: string | null;
  is_active: boolean;
  sort_order: number;
};

export type MenuCategoryView = MenuCategoryRow & {
  items: (MenuItemRow & { imageUrl: string | null })[];
};

export type PublicSitePayload = {
  restaurant: RestaurantRow;
  openStatus: OpenStatusResult;
  notices: NoticeRow[];
  heroNotice: NoticeRow | null;
  hours: HoursRow[];
  hoursByDay: { day: number; label: string; line: string }[];
  menuCategories: MenuCategoryView[];
  featuredItems: (MenuItemRow & {
    imageUrl: string | null;
    categoryName: string;
  })[];
  gallery: (GalleryImageRow & { imageUrl: string | null })[];
  reviews: ReviewRow[];
  googleReviewSummary: ResolvedGoogleReviewSummary;
  promoPosters: PublicPromoPoster[];
  directionsUrl: string | null;
  telHref: string | null;
  mailtoHref: string | null;
  slotIntervalMinutes: number;
};

export type PublicSitePayloadCached = Omit<PublicSitePayload, "openStatus">;

export function attachPublicSiteOpenStatus(
  cached: PublicSitePayloadCached,
  at: Date = new Date(),
): PublicSitePayload {
  return {
    ...cached,
    openStatus: getOpenStatus(at, cached.hours),
  };
}

function buildDirectionsUrl(
  r: Pick<
    RestaurantRow,
    "maps_url" | "address_line" | "postal_code" | "city" | "country"
  >,
) {
  const explicitMapUrl = r.maps_url?.trim();
  if (explicitMapUrl) return explicitMapUrl;

  const usefulParts = [r.address_line, r.postal_code, r.city]
    .map((part) => part?.trim())
    .filter(Boolean) as string[];
  if (usefulParts.length === 0) return null;

  const parts = [...usefulParts, r.country?.trim()].filter(Boolean) as string[];
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(parts.join(", "))}`;
}

function telHref(phone: string | null) {
  if (!phone) return null;
  return `tel:${phone.replace(/[\s()-]/g, "")}`;
}

function mailtoHref(email: string | null) {
  if (!email) return null;
  return `mailto:${email}`;
}


function filterStripNotices(rows: NoticeRow[]): NoticeRow[] {
  return rows.filter(
    (n) => n.is_active && isStripNoticeKind(n.kind),
  );
}

function mapActivePromoPosters(
  posterRows: { id: string; storage_path: string; link_url: string | null }[],
  legacy: {
    enabled: boolean;
    imagePath: string | null;
    linkUrl: string | null;
  },
): PublicPromoPoster[] {
  const posters: PublicPromoPoster[] = [];
  for (const row of posterRows) {
    const imageUrl = getGalleryImageUrl(row.storage_path);
    if (!imageUrl) continue;
    posters.push({
      id: row.id,
      storagePath: row.storage_path,
      imageUrl,
      linkUrl: row.link_url,
    });
  }

  if (posters.length > 0) return posters;

  if (!legacy.enabled || !legacy.imagePath) return [];
  const imageUrl = getGalleryImageUrl(legacy.imagePath);
  if (!imageUrl) return [];
  return [
    {
      id: legacy.imagePath,
      storagePath: legacy.imagePath,
      imageUrl,
      linkUrl: legacy.linkUrl,
    },
  ];
}

async function loadPublicSiteDataUncached(): Promise<PublicSitePayloadCached | null> {
  const sql = getSql();
  if (!sql) {
    throw new PublicContentLoadError("DATABASE_URL is not configured.");
  }

  try {

    const restaurantRows = await sql`
      select
        id, name, tagline, story, phone, email, address_line, city, postal_code,
        country, latitude, longitude, maps_url, social_instagram, social_facebook,
        impressum_content, datenschutz_content, show_notices, show_daily_menu,
        about_image_path,
        about_detail_image_path, promo_modal_enabled, promo_modal_image_path,
        promo_modal_link_url
      from restaurant
      limit 1
    `;
    const restaurantRaw = firstRow<Record<string, unknown>>(restaurantRows);
    if (!restaurantRaw) return null;

    const rid = restaurantRaw.id as string;

    const [noticesQ, hoursQ, galleryQ, catsQ, reviewsQ, postersQ, orderingSettingsQ] =
      await Promise.all([
        sql`
          select id, title, body, starts_on, ends_on, is_active, kind, image_path
          from notice
          where restaurant_id = ${rid}
          order by created_at desc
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
          select id, storage_path, caption, sort_order
          from gallery_image
          where restaurant_id = ${rid}
          order by sort_order asc, created_at desc, id asc
        `,
        sql`
          select id, name, description, sort_order
          from menu_category
          where restaurant_id = ${rid}
          order by sort_order asc
        `,
        sql`
          select id, quote, name, detail, is_active, sort_order
          from review
          where restaurant_id = ${rid}
          order by sort_order asc, created_at desc
        `,
        sql`
          select id, storage_path, link_url
          from promo_poster
          where restaurant_id = ${rid} and is_active = true
          order by created_at desc
        `,
        sql`
          select slot_interval_minutes
          from ordering_settings
          where restaurant_id = ${rid}
          limit 1
        `,
      ]);

    const hours = rowsAsArray<HoursRow>(hoursQ);

    const orderingSettingsRaw = firstRow<{ slot_interval_minutes: number }>(
      orderingSettingsQ,
    );
    const slotIntervalMinutes = Number(
      orderingSettingsRaw?.slot_interval_minutes ?? 15,
    );

    const noticeRows = rowsAsArray<Omit<NoticeRow, "imageUrl">>(noticesQ).map(
      (notice) => ({
        ...notice,
        kind: normalizeNoticeKind(notice.kind),
        imageUrl: getGalleryImageUrl(notice.image_path),
      }),
    );
    const notices = filterStripNotices(noticeRows);
    const heroNotice =
      noticeRows.find(
        (notice) => notice.is_active && normalizeNoticeKind(notice.kind) === "hero",
      ) ?? null;

    const hoursByDay = [0, 1, 2, 3, 4, 5, 6].map((day) => {
      const row = hours.find((h) => h.day_of_week === day);
      const line = row
        ? formatOpeningHoursLine(row)
        : hours.length > 0
          ? "Geschlossen"
          : "—";
      return {
        day,
        label: weekdayLabel(day, "long", "de"),
        line,
      };
    });

    const categories = rowsAsArray<MenuCategoryRow>(catsQ);
    const categoryIds = categories.map((c) => c.id);
    let itemRows: MenuItemRow[] = [];
    if (categoryIds.length > 0) {
      itemRows = rowsAsArray<MenuItemRow>(
        await sql`
        select
          id, category_id, name, description, price_cents, image_path,
          is_available, is_featured, sort_order
        from menu_item
        where category_id = any(${categoryIds}::uuid[])
        order by sort_order asc
      `,
      );
    }

    const byCat = new Map<string, MenuItemRow[]>();
    for (const it of itemRows) {
      const list = byCat.get(it.category_id) ?? [];
      list.push(it);
      byCat.set(it.category_id, list);
    }

    const menuCategories: MenuCategoryView[] = categories.map((c) => ({
      ...c,
      items: (byCat.get(c.id) ?? []).map((i) => ({
        ...i,
        imageUrl: getMenuImageUrl(i.image_path),
      })),
    }));

    const catName = new Map(categories.map((c) => [c.id, c.name] as const));
    const featuredItems = itemRows
      .filter((i) => i.is_featured)
      .sort((a, b) => a.sort_order - b.sort_order)
      .slice(0, 6)
      .map((i) => ({
        ...i,
        imageUrl: getMenuImageUrl(i.image_path),
        categoryName: catName.get(i.category_id) ?? "",
      }));

    const gallery = rowsAsArray<GalleryImageRow>(galleryQ).map((g) => ({
      ...g,
      imageUrl: getGalleryImageUrl(g.storage_path),
    }));
    const reviews = resolvePublicReviews(rowsAsArray<ReviewRow>(reviewsQ));

    const restaurantRow = {
      ...(restaurantRaw as Omit<
        RestaurantRow,
        | "aboutImageUrl"
        | "aboutDetailImageUrl"
        | "promoModalImageUrl"
      >),
      show_notices: Boolean(restaurantRaw.show_notices ?? true),
      show_daily_menu: Boolean(restaurantRaw.show_daily_menu ?? false),
      promo_modal_enabled: Boolean(restaurantRaw.promo_modal_enabled ?? false),
    };

    const googleReviewSummary = await loadGoogleReviewSummary(
      sql,
      rid,
      restaurantRow.maps_url,
    );

    return {
      restaurant: {
        ...restaurantRow,
        aboutImageUrl: getGalleryImageUrl(restaurantRow.about_image_path),
        aboutDetailImageUrl: getGalleryImageUrl(
          restaurantRow.about_detail_image_path,
        ),
        promoModalImageUrl: getGalleryImageUrl(
          restaurantRow.promo_modal_image_path,
        ),
      },
      notices,
      heroNotice,
      hours,
      hoursByDay,
      menuCategories,
      featuredItems,
      gallery,
      reviews,
      googleReviewSummary,
      promoPosters: mapActivePromoPosters(
        rowsAsArray<{
          id: string;
          storage_path: string;
          link_url: string | null;
        }>(postersQ),
        {
          enabled: restaurantRow.promo_modal_enabled,
          imagePath: restaurantRow.promo_modal_image_path,
          linkUrl: restaurantRow.promo_modal_link_url,
        },
      ),
      directionsUrl: buildDirectionsUrl(restaurantRow),
      telHref: telHref(restaurantRow.phone),
      mailtoHref: mailtoHref(restaurantRow.email),
      slotIntervalMinutes,
    };
  } catch (error) {
    throw new PublicContentLoadError(undefined, { cause: error });
  }
}

const loadPublicSiteDataCached = createPublicContentCache(
  loadPublicSiteDataUncached,
  ["loadPublicSiteData"],
);

export async function loadPublicSiteData(): Promise<PublicSitePayload | null> {
  try {
    const cached = await loadPublicSiteDataCached();
    if (!cached) return null;
    return attachPublicSiteOpenStatus(cached);
  } catch {
    return null;
  }
}

async function loadRestaurantLegalUncached() {
  const sql = getSql();
  if (!sql) {
    throw new PublicContentLoadError("DATABASE_URL is not configured.");
  }

  try {
    const rows = await sql`
      select name, impressum_content, datenschutz_content, agb_content
      from restaurant
      limit 1
    `;
    const data = firstRow<{
      name: string;
      impressum_content: string | null;
      datenschutz_content: string | null;
      agb_content: string | null;
    }>(rows);
    if (!data) return null;
    return data;
  } catch (error) {
    throw new PublicContentLoadError(undefined, { cause: error });
  }
}

const loadRestaurantLegalCached = createPublicContentCache(
  loadRestaurantLegalUncached,
  ["loadRestaurantLegal"],
);

export async function loadRestaurantLegal() {
  try {
    return await loadRestaurantLegalCached();
  } catch {
    return null;
  }
}