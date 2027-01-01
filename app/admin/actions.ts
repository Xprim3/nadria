"use server";

import { aboutPhotos, carouselPath } from "@/lib/gallery-layout";
import { revalidatePath } from "next/cache";
import { revalidatePublicContentCache } from "@/lib/data/public-content-cache";
import {
  galleryStoragePathForRestaurant,
  menuItemImagePathForRestaurant,
  noticeImagePathForRestaurant,
} from "@/lib/admin/record-storage";
import { getAdminClient, getRestaurant } from "@/lib/admin/data";
import { firstRow, requireSql, rowsAsArray } from "@/lib/db";
import { normalizeNoticeKind } from "@/lib/notice";
import { sanitizeNoticeHtml } from "@/lib/sanitize-notice-html";
import {
  parsePromoStoragePaths,
  promoPosterSelectionErrors,
} from "@/lib/promo-poster-upload";
import { getMenuPdfPath } from "@/lib/storage/public-urls";
import { uploadMenuItemImageFromFile } from "@/lib/storage/menu-item-upload";
import {
  deleteObject,
  deleteObjects,
  uploadObject,
} from "@/lib/storage/s3";
import {
  validateImageUpload,
  validatePdfUpload,
} from "@/lib/storage/validate-upload";
import {
  isPostgresUndefinedColumn,
  parseAdminGoogleRating,
  parseAdminGoogleReviewCount,
} from "@/lib/public/google-reviews";
import { normalizeHttpsUrlOrNull } from "@/lib/validate-https-url";
import {
  parseNonNegativeCents,
  parsePositiveMinutes,
  parsePriceToCents,
  parseVatRate,
  validateModifierBounds,
} from "@/lib/ordering/validation";

const ADMIN_PATHS = [
  "/",
  "/bestellen",
  "/speisekarte",
  "/admin",
  "/admin/pos",
  "/admin/menu",
  "/admin/categories",
  "/admin/delivery",
  "/admin/hours",
  "/admin/notices",
  "/admin/reviews",
  "/admin/gallery",
  "/admin/promo",
  "/admin/settings",
  "/agb",
];

function text(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function nullableText(formData: FormData, key: string) {
  const value = text(formData, key);
  return value.length > 0 ? value : null;
}

function intValue(formData: FormData, key: string, fallback = 0) {
  const raw = text(formData, key);
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function priceToCents(value: string) {
  try {
    return parsePriceToCents(value);
  } catch {
    return 0;
  }
}

function menuItemFields(formData: FormData) {
  const vatRaw = intValue(formData, "vat_rate", 7);
  return {
    item_number: nullableText(formData, "item_number"),
    allergens: nullableText(formData, "allergens"),
    additives: nullableText(formData, "additives"),
    vat_rate: parseVatRate(vatRaw),
    is_pickup_available: selected(formData, "is_pickup_available"),
    is_delivery_available: selected(formData, "is_delivery_available"),
  };
}

function modifierGroupIds(formData: FormData) {
  return formData
    .getAll("modifier_group_ids")
    .filter((value): value is string => typeof value === "string" && value.length > 0);
}

async function syncMenuItemModifierGroups(
  menuItemId: string,
  groupIds: string[],
) {
  const sql = requireSql();
  const restaurant = await getRestaurant();
  const uniqueIds = [...new Set(groupIds)];

  if (uniqueIds.length > 0) {
    const owned = await sql`
      select id
      from modifier_group
      where restaurant_id = ${restaurant.id}::uuid
        and id = any(${uniqueIds}::uuid[])
    `;
    const ownedIds = rowsAsArray<{ id: string }>(owned).map((row) => row.id);
    if (ownedIds.length !== uniqueIds.length) {
      throw new Error("Invalid modifier group selected.");
    }
  }

  await sql`
    delete from menu_item_modifier_group
    where menu_item_id = ${menuItemId}::uuid
  `;

  for (let index = 0; index < uniqueIds.length; index += 1) {
    const groupId = uniqueIds[index];
    await sql`
      insert into menu_item_modifier_group (menu_item_id, group_id, sort_order)
      values (${menuItemId}::uuid, ${groupId}::uuid, ${index})
    `;
  }
}

function nullableDate(formData: FormData, key: string) {
  const value = text(formData, key);
  return value ? value : null;
}

function nullableTime(formData: FormData, key: string) {
  const value = text(formData, key);
  return value ? value : null;
}

function selected(formData: FormData, key: string) {
  return formData.get(key) === "on";
}

function noticeKind(formData: FormData) {
  return normalizeNoticeKind(text(formData, "kind") || "strip");
}

function revalidateAdmin() {
  revalidatePublicContentCache();
  for (const path of ADMIN_PATHS) revalidatePath(path);
}

function menuPdfKind(formData: FormData) {
  const kind = text(formData, "menu_kind");
  if (kind !== "dineIn" && kind !== "delivery") {
    throw new Error("Unknown menu PDF type.");
  }
  return kind;
}

function storageObjectKey(folder: string, ext: string) {
  const safeExt = ext.replace(/[^a-z0-9]/g, "") || "jpg";
  return `${folder}/${crypto.randomUUID()}.${safeExt}`;
}

function noticeBodyFromForm(formData: FormData) {
  const raw = nullableText(formData, "body");
  if (!raw) return null;
  const cleaned = sanitizeNoticeHtml(raw).trim();
  return cleaned || null;
}

async function uploadImage(
  folder: string,
  file: FormDataEntryValue | null,
) {
  if (!(file instanceof File) || file.size === 0) return null;
  await getAdminClient();
  if (folder === "items") {
    return uploadMenuItemImageFromFile(file);
  }
  const validated = await validateImageUpload(file);
  const path = storageObjectKey(folder, validated.ext);
  await uploadObject(path, validated.bytes, validated.contentType);
  return path;
}

export async function updateMenuPdf(formData: FormData) {
  const kind = menuPdfKind(formData);
  const file = formData.get("pdf");
  if (!(file instanceof File) || file.size === 0) {
    throw new Error("PDF file is required.");
  }

  await getAdminClient();
  const validated = await validatePdfUpload(file);
  const key = getMenuPdfPath(kind);
  await uploadObject(key, validated.bytes, validated.contentType);
  revalidateAdmin();
}

export async function createCategory(formData: FormData) {
  await getAdminClient();
  const restaurant = await getRestaurant();
  const sql = requireSql();
  const name = text(formData, "name");
  if (!name) throw new Error("Category name is required.");

  await sql`
    insert into menu_category (restaurant_id, name, description, sort_order)
    values (
      ${restaurant.id},
      ${name},
      ${nullableText(formData, "description")},
      ${intValue(formData, "sort_order")}
    )
  `;
  revalidateAdmin();
}

export async function updateCategory(formData: FormData) {
  await getAdminClient();
  const sql = requireSql();
  const id = text(formData, "id");
  const name = text(formData, "name");
  if (!id || !name) throw new Error("Category id and name are required.");

  await sql`
    update menu_category
    set
      name = ${name},
      description = ${nullableText(formData, "description")},
      sort_order = ${intValue(formData, "sort_order")}
    where id = ${id}::uuid
  `;
  revalidateAdmin();
}

export async function deleteCategory(formData: FormData) {
  await getAdminClient();
  const sql = requireSql();
  const id = text(formData, "id");
  if (!id) throw new Error("Category id is required.");

  await sql`delete from menu_category where id = ${id}::uuid`;
  revalidateAdmin();
}

export async function createMenuItem(formData: FormData) {
  await getAdminClient();
  const sql = requireSql();
  const categoryId = text(formData, "category_id");
  const name = text(formData, "name");
  if (!categoryId || !name) throw new Error("Category and item name are required.");

  const image_path = await uploadImage("items", formData.get("image"));
  const extra = menuItemFields(formData);
  const inserted = await sql`
    insert into menu_item (
      category_id, name, description, price_cents, image_path,
      is_available, is_featured, sort_order, item_number, allergens, additives,
      vat_rate, is_pickup_available, is_delivery_available
    )
    values (
      ${categoryId}::uuid,
      ${name},
      ${nullableText(formData, "description")},
      ${priceToCents(text(formData, "price"))},
      ${image_path},
      ${selected(formData, "is_available")},
      ${selected(formData, "is_featured")},
      ${intValue(formData, "sort_order")},
      ${extra.item_number},
      ${extra.allergens},
      ${extra.additives},
      ${extra.vat_rate},
      ${extra.is_pickup_available},
      ${extra.is_delivery_available}
    )
    returning id
  `;
  const newId = firstRow<{ id: string }>(inserted)?.id;
  if (newId) {
    await syncMenuItemModifierGroups(newId, modifierGroupIds(formData));
  }
  revalidateAdmin();
}

export async function updateMenuItem(formData: FormData) {
  await getAdminClient();
  const sql = requireSql();
  const id = text(formData, "id");
  const categoryId = text(formData, "category_id");
  const name = text(formData, "name");
  if (!id || !categoryId || !name) {
    throw new Error("Item id, category, and name are required.");
  }

  const restaurant = await getRestaurant();
  const storedImagePath = await menuItemImagePathForRestaurant(
    sql,
    restaurant.id,
    id,
  );
  const clearImage =
    formData.get("clear_image") === "on" ||
    formData.get("clear_image") === "true";
  const uploadedImagePath = await uploadImage("items", formData.get("image"));
  const extra = menuItemFields(formData);
  let nextImagePath = storedImagePath;
  let pathToDelete: string | null = null;
  if (clearImage) {
    nextImagePath = null;
    pathToDelete = storedImagePath;
  } else if (uploadedImagePath) {
    nextImagePath = uploadedImagePath;
    if (storedImagePath) pathToDelete = storedImagePath;
  }
  await sql`
    update menu_item
    set
      category_id = ${categoryId}::uuid,
      name = ${name},
      description = ${nullableText(formData, "description")},
      price_cents = ${priceToCents(text(formData, "price"))},
      image_path = ${nextImagePath},
      is_available = ${selected(formData, "is_available")},
      is_featured = ${selected(formData, "is_featured")},
      sort_order = ${intValue(formData, "sort_order")},
      item_number = ${extra.item_number},
      allergens = ${extra.allergens},
      additives = ${extra.additives},
      vat_rate = ${extra.vat_rate},
      is_pickup_available = ${extra.is_pickup_available},
      is_delivery_available = ${extra.is_delivery_available}
    where id = ${id}::uuid
  `;
  await syncMenuItemModifierGroups(id, modifierGroupIds(formData));
  if (pathToDelete) {
    try {
      await deleteObject(pathToDelete);
    } catch {
      /* best-effort storage cleanup */
    }
  }
  revalidateAdmin();
}

export async function deleteMenuItem(formData: FormData) {
  await getAdminClient();
  const restaurant = await getRestaurant();
  const sql = requireSql();
  const id = text(formData, "id");
  if (!id) throw new Error("Item id is required.");
  const imagePathValue = await menuItemImagePathForRestaurant(
    sql,
    restaurant.id,
    id,
  );

  await sql`delete from menu_item where id = ${id}::uuid`;
  if (imagePathValue) {
    await deleteObject(imagePathValue);
  }
  revalidateAdmin();
}

export async function updateOpeningHour(formData: FormData) {
  await getAdminClient();
  const restaurant = await getRestaurant();
  const sql = requireSql();
  const isClosed = selected(formData, "is_closed");
  const dayOfWeek = intValue(formData, "day_of_week");
  const openTime = isClosed ? null : nullableTime(formData, "open_time");
  const closeTime = isClosed ? null : nullableTime(formData, "close_time");
  const secondOpenTime = isClosed
    ? null
    : nullableTime(formData, "second_open_time");
  const secondCloseTime = isClosed
    ? null
    : nullableTime(formData, "second_close_time");

  await sql`
    insert into opening_hours (
      restaurant_id, day_of_week, is_closed, open_time, close_time,
      second_open_time, second_close_time
    )
    values (
      ${restaurant.id}::uuid,
      ${dayOfWeek},
      ${isClosed},
      ${openTime},
      ${closeTime},
      ${secondOpenTime},
      ${secondCloseTime}
    )
    on conflict (restaurant_id, day_of_week)
    do update set
      is_closed = excluded.is_closed,
      open_time = excluded.open_time,
      close_time = excluded.close_time,
      second_open_time = excluded.second_open_time,
      second_close_time = excluded.second_close_time
  `;
  revalidateAdmin();
}

export async function copyOpeningHoursToWeek(formData: FormData) {
  await getAdminClient();
  const restaurant = await getRestaurant();
  const sql = requireSql();
  const sourceDay = intValue(formData, "source_day", 1);

  const sourceRows = await sql`
    select is_closed, open_time, close_time, second_open_time, second_close_time
    from opening_hours
    where restaurant_id = ${restaurant.id}::uuid and day_of_week = ${sourceDay}
    limit 1
  `;
  const source = firstRow<{
    is_closed: boolean;
    open_time: string | null;
    close_time: string | null;
    second_open_time: string | null;
    second_close_time: string | null;
  }>(sourceRows);

  if (!source) throw new Error("Please save the source day first.");

  // Monday is day zero. Write the remaining days atomically.
  await sql`
    insert into opening_hours (
      restaurant_id, day_of_week, is_closed, open_time, close_time,
      second_open_time, second_close_time
    )
    select ${restaurant.id}::uuid, d, ${source.is_closed}::boolean,
      ${source.is_closed ? null : source.open_time}::time,
      ${source.is_closed ? null : source.close_time}::time,
      ${source.is_closed ? null : source.second_open_time}::time,
      ${source.is_closed ? null : source.second_close_time}::time
    from generate_series(1, 6) as days(d)
    where d <> ${sourceDay}::int
    on conflict (restaurant_id, day_of_week)
    do update set
      is_closed = excluded.is_closed,
      open_time = excluded.open_time,
      close_time = excluded.close_time,
      second_open_time = excluded.second_open_time,
      second_close_time = excluded.second_close_time
  `;
  revalidateAdmin();
}

export async function createNotice(formData: FormData) {
  await getAdminClient();
  const restaurant = await getRestaurant();
  const sql = requireSql();
  const title = text(formData, "title");
  if (!title) throw new Error("Notice title is required.");
  const image_path = await uploadImage("notices", formData.get("image"));

  await sql`
    insert into notice (
      restaurant_id, title, body, starts_on, ends_on, is_active, kind, image_path
    )
    values (
      ${restaurant.id}::uuid,
      ${title},
      ${noticeBodyFromForm(formData)},
      ${nullableDate(formData, "starts_on")},
      ${nullableDate(formData, "ends_on")},
      ${selected(formData, "is_active")},
      ${noticeKind(formData)},
      ${image_path}
    )
  `;
  revalidateAdmin();
}

export async function updateNotice(formData: FormData) {
  await getAdminClient();
  const sql = requireSql();
  const id = text(formData, "id");
  const title = text(formData, "title");
  const restaurant = await getRestaurant();
  if (!id || !title) throw new Error("Notice id and title are required.");
  const storedImagePath = await noticeImagePathForRestaurant(
    sql,
    restaurant.id,
    id,
  );
  const uploadedImagePath = await uploadImage("notices", formData.get("image"));
  const nextImagePath = uploadedImagePath ?? storedImagePath;

  await sql`
    update notice
    set
      title = ${title},
      body = ${noticeBodyFromForm(formData)},
      starts_on = ${nullableDate(formData, "starts_on")},
      ends_on = ${nullableDate(formData, "ends_on")},
      is_active = ${selected(formData, "is_active")},
      kind = ${noticeKind(formData)},
      image_path = ${nextImagePath}
    where id = ${id}::uuid
  `;
  if (uploadedImagePath && storedImagePath) {
    await deleteObject(storedImagePath);
  }
  revalidateAdmin();
}

export async function deleteNotice(formData: FormData) {
  await getAdminClient();
  const restaurant = await getRestaurant();
  const sql = requireSql();
  const id = text(formData, "id");
  if (!id) throw new Error("Notice id is required.");
  const imagePathValue = await noticeImagePathForRestaurant(
    sql,
    restaurant.id,
    id,
  );

  await sql`delete from notice where id = ${id}::uuid`;
  if (imagePathValue) {
    await deleteObject(imagePathValue);
  }
  revalidateAdmin();
}

export async function updateGoogleReviewSettings(formData: FormData) {
  await getAdminClient();
  const restaurant = await getRestaurant();
  const sql = requireSql();

  const googleRating = parseAdminGoogleRating(text(formData, "google_rating"));
  const googleReviewCount = parseAdminGoogleReviewCount(
    text(formData, "google_review_count"),
  );
  const listingRaw = nullableText(formData, "google_listing_url");
  const writeRaw = nullableText(formData, "google_write_review_url");
  const googleListingUrl = listingRaw
    ? normalizeHttpsUrlOrNull(listingRaw)
    : null;
  const googleWriteReviewUrl = writeRaw
    ? normalizeHttpsUrlOrNull(writeRaw)
    : null;
  if (listingRaw && !googleListingUrl) {
    throw new Error("Google listing URL must be a valid https URL.");
  }
  if (writeRaw && !googleWriteReviewUrl) {
    throw new Error("Google write review URL must be a valid https URL.");
  }

  try {
    await sql`
      update restaurant
      set
        google_rating = ${googleRating},
        google_review_count = ${googleReviewCount},
        google_listing_url = ${googleListingUrl},
        google_write_review_url = ${googleWriteReviewUrl}
      where id = ${restaurant.id}::uuid
    `;
  } catch (err) {
    if (isPostgresUndefinedColumn(err)) {
      throw new Error(
        "Google rating fields are not in the database yet. Run the google_review_settings migration on production before saving.",
      );
    }
    throw err;
  }
  revalidateAdmin();
}

export async function createReview(formData: FormData) {
  await getAdminClient();
  const restaurant = await getRestaurant();
  const sql = requireSql();
  const quote = text(formData, "quote");
  const name = text(formData, "name");
  if (!quote || !name) throw new Error("Review text and guest name are required.");

  await sql`
    insert into review (
      restaurant_id, quote, name, detail, is_active, sort_order
    )
    values (
      ${restaurant.id}::uuid,
      ${quote},
      ${name},
      ${nullableText(formData, "detail")},
      ${selected(formData, "is_active")},
      ${intValue(formData, "sort_order")}
    )
  `;
  revalidateAdmin();
}

export async function updateReview(formData: FormData) {
  await getAdminClient();
  const sql = requireSql();
  const id = text(formData, "id");
  const quote = text(formData, "quote");
  const name = text(formData, "name");
  if (!id || !quote || !name) {
    throw new Error("Review id, text, and guest name are required.");
  }

  await sql`
    update review
    set
      quote = ${quote},
      name = ${name},
      detail = ${nullableText(formData, "detail")},
      is_active = ${selected(formData, "is_active")},
      sort_order = ${intValue(formData, "sort_order")}
    where id = ${id}::uuid
  `;
  revalidateAdmin();
}

export async function deleteReview(formData: FormData) {
  await getAdminClient();
  const sql = requireSql();
  const id = text(formData, "id");
  if (!id) throw new Error("Review id is required.");

  await sql`delete from review where id = ${id}::uuid`;
  revalidateAdmin();
}

export async function saveAboutPhoto(formData: FormData) {
  await getAdminClient();
  const restaurant = await getRestaurant();
  const slot = intValue(formData, "slot");
  if (!aboutPhotos.some((photo) => photo.slot === slot))
    throw new Error("Unknown position.");
  const folder = `story/${slot}`;
  const sql = requireSql();
  const caption = nullableText(formData, "caption");
  const id = text(formData, "id");
  const previous = id
    ? await galleryStoragePathForRestaurant(sql, restaurant.id, id)
    : null;
  if (id && !previous?.startsWith(folder + "/"))
    throw new Error("Invalid photo.");
  const path = await uploadImage(folder, formData.get("image"));
  if (!path) throw new Error("Choose a photo.");
  try {
    const saved = previous
      ? await sql`update gallery_image set storage_path=${path},caption=${caption}
          where id=${id}::uuid and restaurant_id=${restaurant.id}::uuid and storage_path=${previous} returning id`
      : await sql`insert into gallery_image (restaurant_id,storage_path,caption,sort_order)
          values (${restaurant.id}::uuid,${path},${caption},${slot}) returning id`;
    if (!firstRow(saved)) throw new Error("Photo changed. Refresh and retry.");
  } catch (error) {
    await deleteObject(path);
    throw error;
  }
  if (previous) await deleteObject(previous);
  revalidateAdmin();
}

export async function createGalleryImage(formData: FormData) {
  await getAdminClient();
  const restaurant = await getRestaurant();
  const sql = requireSql();
  const images = formData
    .getAll("image")
    .filter((file): file is File => file instanceof File && file.size > 0);
  if (!images.length) throw new Error("Image is required.");
  const sortOrder = intValue(formData, "sort_order");
  const captions = formData.getAll("caption").map((v) => String(v).trim());
  if (images.length !== captions.length || captions.some((c) => !c))
    throw new Error("Caption required for each photo.");
  const paths: string[] = [];
  try {
    for (const image of images) {
      const path = await uploadImage("slider", image);
      if (!path) throw new Error("Image required.");
      paths.push(path);
    }
    const records = paths.map((path, i) => ({
      path,
      caption: captions[i],
      position: sortOrder + i,
    }));
    await sql`
      insert into gallery_image (restaurant_id, storage_path, caption, sort_order)
      select ${restaurant.id}::uuid, path, caption, position
      from jsonb_to_recordset(${JSON.stringify(records)}::jsonb) as photos(path text, caption text, position int)
    `;
  } catch (error) {
    if (paths.length) await deleteObjects(paths);
    throw error;
  }
  revalidateAdmin();
}

export async function updateGalleryImage(formData: FormData) {
  await getAdminClient();
  const sql = requireSql();
  const id = text(formData, "id");
  const restaurant = await getRestaurant();
  if (!id) throw new Error("Image id is required.");
  const storedPath = await galleryStoragePathForRestaurant(
    sql,
    restaurant.id,
    id,
  );

  if (!storedPath || !carouselPath(storedPath)) throw new Error("Invalid gallery image.");
  const uploadedPath = await uploadImage(
    "slider",
    formData.get("image"),
  );
  const nextPath = uploadedPath ?? storedPath;
  await sql`
    update gallery_image
    set
      storage_path = ${nextPath},
      caption = ${nullableText(formData, "caption")},
      sort_order = ${intValue(formData, "sort_order")}
    where id = ${id}::uuid
  `;
  if (uploadedPath && storedPath) {
    await deleteObject(storedPath);
  }
  revalidateAdmin();
}

export async function deleteGalleryImage(formData: FormData) {
  await getAdminClient();
  const restaurant = await getRestaurant();
  const sql = requireSql();
  const id = text(formData, "id");
  if (!id) throw new Error("Image id is required.");
  const storagePath = await galleryStoragePathForRestaurant(
    sql,
    restaurant.id,
    id,
  );

  await sql`delete from gallery_image where id = ${id}::uuid`;
  if (storagePath) {
    await deleteObject(storagePath);
  }
  revalidateAdmin();
}

export async function updateRestaurantSettings(formData: FormData) {
  await getAdminClient();
  const sql = requireSql();
  const {id} = await getRestaurant();
  const value = (key:string)=>nullableText(formData,key);
  const url = (key:string)=>normalizeHttpsUrlOrNull(value(key));
  const result = await (async ()=>{
    switch(text(formData,"section")){
      case "profile": {
        const name=text(formData,"name");
        if(!name||/[\r\n]/.test(name)) throw new Error("Invalid restaurant name.");
        return sql`update restaurant set name=${name},story=${value("story")} where id=${id}::uuid returning id`;
      }
      case "contact":
        return sql`update restaurant set phone=${value("phone")}, email=${value("email")},
          address_line=${value("address_line")}, city=${value("city")}, postal_code=${value("postal_code")},
          country=${value("country")??"Germany"},maps_url=${url("maps_url")}
          where id=${id}::uuid returning id`;
      case "social":
        return sql`update restaurant set social_instagram=${url("social_instagram")},social_facebook=${url("social_facebook")}
          where id=${id}::uuid returning id`;
      case "visibility":
        return sql`update restaurant set show_notices=${selected(formData,"show_notices")} where id=${id}::uuid returning id`;
      case "legal":
        return sql`update restaurant set impressum_content=${value("impressum_content")},
          datenschutz_content=${value("datenschutz_content")},agb_content=${value("agb_content")}
          where id=${id}::uuid returning id`;
      default: throw new Error("Unknown settings section.");
    }
  })();
  if(!firstRow(result))throw new Error("Restaurant not found.");
  revalidateAdmin();
  revalidatePath("/admin","layout");
  revalidatePath("/imprint");
  revalidatePath("/privacy");
}

/** Server-side upload + DB insert for promo posters (no browser S3). */
export async function createPromoPosterFromForm(
  formData: FormData,
): Promise<{ ok: true } | { ok: false; error: string }> {
  await getAdminClient();
  const files = formData
    .getAll("promo_image")
    .filter((entry): entry is File => entry instanceof File);
  const problems = promoPosterSelectionErrors(files);
  if (problems.length > 0) {
    return { ok: false, error: problems.join(" ") };
  }

  const link = formData.get("link_url");
  let linkUrl: string | null = null;
  if (typeof link === "string" && link.trim()) {
    linkUrl = normalizeHttpsUrlOrNull(link);
  }
  const isActive = formData.get("is_active") === "on";
  const uploaded: string[] = [];

  try {
    for (const file of files) {
      const validated = await validateImageUpload(file);
      const finalPath = `promo/${crypto.randomUUID()}.${validated.ext}`;
      await uploadObject(finalPath, validated.bytes, validated.contentType);
      uploaded.push(finalPath);
    }
    return await createPromoPoster({
      storagePaths: uploaded,
      linkUrl,
      isActive,
    });
  } catch (error) {
    await deleteObjects(uploaded);
    const message =
      error instanceof Error ? error.message : "Could not upload posters.";
    return { ok: false, error: message };
  }
}

export async function createPromoPoster(input: {
  storagePaths: string[];
  linkUrl: string | null;
  isActive: boolean;
}) {
  await getAdminClient();
  const restaurant = await getRestaurant();
  const sql = requireSql();
  const parsed = parsePromoStoragePaths(input?.storagePaths);
  if (!parsed.ok) return parsed;

  const linkUrl =
    typeof input.linkUrl === "string" && input.linkUrl.trim()
      ? normalizeHttpsUrlOrNull(input.linkUrl)
      : null;

  try {
    // Insert the batch together, preserving the previous newest-first ordering.
    await sql`
      insert into promo_poster (restaurant_id, storage_path, link_url, is_active, created_at)
      select ${restaurant.id}::uuid, path, ${linkUrl}, ${input.isActive === true},
        now() + ordinal * interval '1 microsecond'
      from unnest(${parsed.paths}::text[]) with ordinality as batch(path, ordinal)
    `;
  } catch (error) {
    try {
      await deleteObjects(parsed.paths);
    } catch {
      // Keep the insert error.
    }
    const message =
      error instanceof Error ? error.message : "Could not save posters.";
    return { ok: false as const, error: message };
  }
  revalidateAdmin();
  return { ok: true as const };
}

export async function updatePromoPoster(formData: FormData) {
  await getAdminClient();
  const restaurant = await getRestaurant();
  const sql = requireSql();
  const id = text(formData, "id");
  if (!id) throw new Error("Poster id is required.");

  await sql`
    update promo_poster
    set
      link_url = ${normalizeHttpsUrlOrNull(nullableText(formData, "link_url"))},
      is_active = ${selected(formData, "is_active")}
    where id = ${id}::uuid and restaurant_id = ${restaurant.id}::uuid
  `;
  revalidateAdmin();
}

export async function deletePromoPoster(formData: FormData) {
  await getAdminClient();
  const restaurant = await getRestaurant();
  const sql = requireSql();
  const id = text(formData, "id");
  if (!id) throw new Error("Poster id is required.");

  const rows = await sql`
    select id, storage_path
    from promo_poster
    where id = ${id}::uuid and restaurant_id = ${restaurant.id}::uuid
    limit 1
  `;
  const data = firstRow<{ id: string; storage_path: string }>(rows);
  if (!data) throw new Error("Poster not found.");

  await sql`
    delete from promo_poster
    where id = ${id}::uuid and restaurant_id = ${restaurant.id}::uuid
  `;

  const countRows = await sql`
    select count(*)::int as count
    from promo_poster
    where storage_path = ${data.storage_path}
  `;
  const count = firstRow<{ count: number }>(countRows)?.count ?? 0;
  if (!count && data.storage_path) {
    await deleteObject(data.storage_path);
  }
  revalidateAdmin();
}

export async function createModifierGroup(formData: FormData) {
  await getAdminClient();
  const restaurant = await getRestaurant();
  const sql = requireSql();
  const name = text(formData, "name");
  if (!name) throw new Error("Modifier group name is required.");

  const isRequired = selected(formData, "is_required");
  const bounds = validateModifierBounds({
    isRequired,
    minSelect: intValue(formData, "min_select"),
    maxSelect: intValue(formData, "max_select", 1),
  });

  await sql`
    insert into modifier_group (
      restaurant_id, name, description, is_required, min_select, max_select,
      sort_order
    )
    values (
      ${restaurant.id}::uuid,
      ${name},
      ${nullableText(formData, "description")},
      ${isRequired},
      ${bounds.minSelect},
      ${bounds.maxSelect},
      ${intValue(formData, "sort_order")}
    )
  `;
  revalidateAdmin();
}

export async function updateModifierGroup(formData: FormData) {
  await getAdminClient();
  const restaurant = await getRestaurant();
  const sql = requireSql();
  const id = text(formData, "id");
  const name = text(formData, "name");
  if (!id || !name) {
    throw new Error("Modifier group id and name are required.");
  }

  const isRequired = selected(formData, "is_required");
  const bounds = validateModifierBounds({
    isRequired,
    minSelect: intValue(formData, "min_select"),
    maxSelect: intValue(formData, "max_select", 1),
  });

  await sql`
    update modifier_group
    set
      name = ${name},
      description = ${nullableText(formData, "description")},
      is_required = ${isRequired},
      min_select = ${bounds.minSelect},
      max_select = ${bounds.maxSelect},
      sort_order = ${intValue(formData, "sort_order")}
    where id = ${id}::uuid and restaurant_id = ${restaurant.id}::uuid
  `;
  revalidateAdmin();
}

export async function deleteModifierGroup(formData: FormData) {
  await getAdminClient();
  const restaurant = await getRestaurant();
  const sql = requireSql();
  const id = text(formData, "id");
  if (!id) throw new Error("Modifier group id is required.");

  await sql`
    delete from modifier_group
    where id = ${id}::uuid and restaurant_id = ${restaurant.id}::uuid
  `;
  revalidateAdmin();
}

export async function createModifierOption(formData: FormData) {
  await getAdminClient();
  const restaurant = await getRestaurant();
  const sql = requireSql();
  const groupId = text(formData, "group_id");
  const name = text(formData, "name");
  if (!groupId || !name) {
    throw new Error("Group and option name are required.");
  }

  const group = firstRow<{ id: string }>(
    await sql`
      select id from modifier_group
      where id = ${groupId}::uuid and restaurant_id = ${restaurant.id}::uuid
      limit 1
    `,
  );
  if (!group) throw new Error("Modifier group not found.");

  await sql`
    insert into modifier_option (
      group_id, name, price_cents, is_available, sort_order
    )
    values (
      ${groupId}::uuid,
      ${name},
      ${parseNonNegativeCents(priceToCents(text(formData, "price")), "Extra price")},
      ${selected(formData, "is_available")},
      ${intValue(formData, "sort_order")}
    )
  `;
  revalidateAdmin();
}

export async function updateModifierOption(formData: FormData) {
  await getAdminClient();
  const restaurant = await getRestaurant();
  const sql = requireSql();
  const id = text(formData, "id");
  const name = text(formData, "name");
  if (!id || !name) throw new Error("Option id and name are required.");

  await sql`
    update modifier_option mo
    set
      name = ${name},
      price_cents = ${parseNonNegativeCents(
        priceToCents(text(formData, "price")),
        "Extra price",
      )},
      is_available = ${selected(formData, "is_available")},
      sort_order = ${intValue(formData, "sort_order")}
    from modifier_group mg
    where mo.id = ${id}::uuid
      and mo.group_id = mg.id
      and mg.restaurant_id = ${restaurant.id}::uuid
  `;
  revalidateAdmin();
}

export async function deleteModifierOption(formData: FormData) {
  await getAdminClient();
  const restaurant = await getRestaurant();
  const sql = requireSql();
  const id = text(formData, "id");
  if (!id) throw new Error("Option id is required.");

  await sql`
    delete from modifier_option mo
    using modifier_group mg
    where mo.id = ${id}::uuid
      and mo.group_id = mg.id
      and mg.restaurant_id = ${restaurant.id}::uuid
  `;
  revalidateAdmin();
}

export async function createDeliveryZone(formData: FormData) {
  await getAdminClient();
  const restaurant = await getRestaurant();
  const sql = requireSql();
  const name = text(formData, "name");
  if (!name) throw new Error("Delivery zone name is required.");

  await sql`
    insert into delivery_zone (
      restaurant_id, name, postal_code, fee_cents, min_order_cents, is_active,
      sort_order
    )
    values (
      ${restaurant.id}::uuid,
      ${name},
      ${nullableText(formData, "postal_code")},
      ${parseNonNegativeCents(priceToCents(text(formData, "fee")), "Delivery fee")},
      ${parseNonNegativeCents(
        priceToCents(text(formData, "min_order")),
        "Minimum order",
      )},
      ${selected(formData, "is_active")},
      ${intValue(formData, "sort_order")}
    )
  `;
  revalidateAdmin();
}

export async function updateDeliveryZone(formData: FormData) {
  await getAdminClient();
  const restaurant = await getRestaurant();
  const sql = requireSql();
  const id = text(formData, "id");
  const name = text(formData, "name");
  if (!id || !name) throw new Error("Zone id and name are required.");

  await sql`
    update delivery_zone
    set
      name = ${name},
      postal_code = ${nullableText(formData, "postal_code")},
      fee_cents = ${parseNonNegativeCents(
        priceToCents(text(formData, "fee")),
        "Delivery fee",
      )},
      min_order_cents = ${parseNonNegativeCents(
        priceToCents(text(formData, "min_order")),
        "Minimum order",
      )},
      is_active = ${selected(formData, "is_active")},
      sort_order = ${intValue(formData, "sort_order")}
    where id = ${id}::uuid and restaurant_id = ${restaurant.id}::uuid
  `;
  revalidateAdmin();
}

export async function deleteDeliveryZone(formData: FormData) {
  await getAdminClient();
  const restaurant = await getRestaurant();
  const sql = requireSql();
  const id = text(formData, "id");
  if (!id) throw new Error("Zone id is required.");

  await sql`
    delete from delivery_zone
    where id = ${id}::uuid and restaurant_id = ${restaurant.id}::uuid
  `;
  revalidateAdmin();
}

export async function updateOrderingSettings(formData: FormData) {
  await getAdminClient();
  const restaurant = await getRestaurant();
  const sql = requireSql();

  const defaultPickupMinutes = parsePositiveMinutes(
    intValue(formData, "default_pickup_minutes", 20),
    "Pickup time",
  );
  const defaultDeliveryMinutes = parsePositiveMinutes(
    intValue(formData, "default_delivery_minutes", 45),
    "Delivery time",
  );
  const slotIntervalMinutes = parsePositiveMinutes(
    intValue(formData, "slot_interval_minutes", 15),
    "Time slot interval",
  );
  const minOrderCents = parseNonNegativeCents(
    priceToCents(text(formData, "min_order")),
    "Minimum order",
  );

  await sql`
    insert into ordering_settings (
      restaurant_id, ordering_enabled, pickup_enabled, delivery_enabled,
      default_pickup_minutes, default_delivery_minutes, slot_interval_minutes,
      min_order_cents, allow_preorders, pause_message
    )
    values (
      ${restaurant.id}::uuid,
      ${selected(formData, "ordering_enabled")},
      ${selected(formData, "pickup_enabled")},
      ${selected(formData, "delivery_enabled")},
      ${defaultPickupMinutes},
      ${defaultDeliveryMinutes},
      ${slotIntervalMinutes},
      ${minOrderCents},
      ${selected(formData, "allow_preorders")},
      ${nullableText(formData, "pause_message")}
    )
    on conflict (restaurant_id)
    do update set
      ordering_enabled = excluded.ordering_enabled,
      pickup_enabled = excluded.pickup_enabled,
      delivery_enabled = excluded.delivery_enabled,
      default_pickup_minutes = excluded.default_pickup_minutes,
      default_delivery_minutes = excluded.default_delivery_minutes,
      slot_interval_minutes = excluded.slot_interval_minutes,
      min_order_cents = excluded.min_order_cents,
      allow_preorders = excluded.allow_preorders,
      pause_message = excluded.pause_message
  `;
  revalidateAdmin();
}