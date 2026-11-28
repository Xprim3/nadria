"use server";

import { revalidatePath } from "next/cache";
import { getAdminClient, getRestaurant } from "@/lib/admin/data";
import { firstRow, requireSql, rowsAsArray } from "@/lib/db";
import { normalizeNoticeKind } from "@/lib/notice";
import {
  parsePromoStoragePaths,
  promoPosterSelectionErrors,
  promoPosterStoragePath,
} from "@/lib/promo-poster-upload";
import { getMenuPdfPath } from "@/lib/storage/public-urls";
import {
  deleteObject,
  deleteObjects,
  uploadFile,
} from "@/lib/storage/s3";

const ADMIN_PATHS = [
  "/",
  "/admin",
  "/admin/menu",
  "/admin/categories",
  "/admin/hours",
  "/admin/notices",
  "/admin/reviews",
  "/admin/gallery",
  "/admin/promo",
  "/admin/settings",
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
  const normalized = value.replace(",", ".").trim();
  const parsed = Number.parseFloat(normalized);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return Math.round(parsed * 100);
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
  for (const path of ADMIN_PATHS) revalidatePath(path);
}

function menuPdfKind(formData: FormData) {
  const kind = text(formData, "menu_kind");
  if (kind !== "dineIn" && kind !== "delivery") {
    throw new Error("Unknown menu PDF type.");
  }
  return kind;
}

function imagePath(folder: string, file: File) {
  const rawExt = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
  const ext = rawExt.replace(/[^a-z0-9]/g, "") || "jpg";
  return `${folder}/${crypto.randomUUID()}.${ext}`;
}

async function uploadImage(
  folder: string,
  file: FormDataEntryValue | null,
) {
  if (!(file instanceof File) || file.size === 0) return null;
  await getAdminClient();
  const path = imagePath(folder, file);
  await uploadFile(path, file);
  return path;
}

function galleryArea(formData: FormData) {
  const area = text(formData, "gallery_area");
  if (area === "hero") return "hero";
  return area === "static" ? "static" : "slider";
}

function galleryFolderFromPath(path: string | null) {
  if (path?.startsWith("hero/")) return "hero";
  return path?.startsWith("static/") ? "static" : "slider";
}

export async function updateMenuPdf(formData: FormData) {
  const kind = menuPdfKind(formData);
  const file = formData.get("pdf");
  if (!(file instanceof File) || file.size === 0) {
    throw new Error("PDF file is required.");
  }

  await getAdminClient();
  await uploadFile(getMenuPdfPath(kind), file);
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
  await sql`
    insert into menu_item (
      category_id, name, description, price_cents, image_path,
      is_available, is_featured, sort_order
    )
    values (
      ${categoryId}::uuid,
      ${name},
      ${nullableText(formData, "description")},
      ${priceToCents(text(formData, "price"))},
      ${image_path},
      ${selected(formData, "is_available")},
      ${selected(formData, "is_featured")},
      ${intValue(formData, "sort_order")}
    )
  `;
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

  const currentImagePath = nullableText(formData, "current_image_path");
  const uploadedImagePath = await uploadImage("items", formData.get("image"));
  await sql`
    update menu_item
    set
      category_id = ${categoryId}::uuid,
      name = ${name},
      description = ${nullableText(formData, "description")},
      price_cents = ${priceToCents(text(formData, "price"))},
      image_path = ${uploadedImagePath ?? currentImagePath},
      is_available = ${selected(formData, "is_available")},
      is_featured = ${selected(formData, "is_featured")},
      sort_order = ${intValue(formData, "sort_order")}
    where id = ${id}::uuid
  `;
  revalidateAdmin();
}

export async function deleteMenuItem(formData: FormData) {
  await getAdminClient();
  const sql = requireSql();
  const id = text(formData, "id");
  const imagePathValue = nullableText(formData, "image_path");
  if (!id) throw new Error("Item id is required.");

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

  for (const day of [1, 2, 3, 4, 5, 6]) {
    await sql`
      insert into opening_hours (
        restaurant_id, day_of_week, is_closed, open_time, close_time,
        second_open_time, second_close_time
      )
      values (
        ${restaurant.id}::uuid,
        ${day},
        ${source.is_closed},
        ${source.is_closed ? null : source.open_time},
        ${source.is_closed ? null : source.close_time},
        ${source.is_closed ? null : source.second_open_time},
        ${source.is_closed ? null : source.second_close_time}
      )
      on conflict (restaurant_id, day_of_week)
      do update set
        is_closed = excluded.is_closed,
        open_time = excluded.open_time,
        close_time = excluded.close_time,
        second_open_time = excluded.second_open_time,
        second_close_time = excluded.second_close_time
    `;
  }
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
      ${nullableText(formData, "body")},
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
  const currentImagePath = nullableText(formData, "current_image_path");
  if (!id || !title) throw new Error("Notice id and title are required.");
  const uploadedImagePath = await uploadImage("notices", formData.get("image"));

  await sql`
    update notice
    set
      title = ${title},
      body = ${nullableText(formData, "body")},
      starts_on = ${nullableDate(formData, "starts_on")},
      ends_on = ${nullableDate(formData, "ends_on")},
      is_active = ${selected(formData, "is_active")},
      kind = ${noticeKind(formData)},
      image_path = ${uploadedImagePath ?? currentImagePath}
    where id = ${id}::uuid
  `;
  if (uploadedImagePath && currentImagePath) {
    await deleteObject(currentImagePath);
  }
  revalidateAdmin();
}

export async function deleteNotice(formData: FormData) {
  await getAdminClient();
  const sql = requireSql();
  const id = text(formData, "id");
  const imagePathValue = nullableText(formData, "image_path");
  if (!id) throw new Error("Notice id is required.");

  await sql`delete from notice where id = ${id}::uuid`;
  if (imagePathValue) {
    await deleteObject(imagePathValue);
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

export async function createGalleryImage(formData: FormData) {
  await getAdminClient();
  const restaurant = await getRestaurant();
  const sql = requireSql();
  const area = galleryArea(formData);
  const images = formData
    .getAll("image")
    .filter((file): file is File => file instanceof File && file.size > 0);
  if (images.length === 0) throw new Error("Image is required.");

  const caption = nullableText(formData, "caption");
  const sortOrder = intValue(formData, "sort_order");

  if (area === "static") {
    const slot = Math.min(4, Math.max(1, intValue(formData, "static_slot", 1)));
    const storage_path = await uploadImage("static", images[0]);
    if (!storage_path) throw new Error("Image is required.");

    const existing = await sql`
      select id, storage_path
      from gallery_image
      where restaurant_id = ${restaurant.id}::uuid
        and sort_order = ${slot}
        and storage_path like 'static/%'
    `;

    const existingRows = rowsAsArray<{ id: string; storage_path: string }>(
      existing,
    );
    const existingIds = existingRows.map((row) => row.id);
    const existingPaths = existingRows.map((row) => row.storage_path);
    if (existingIds.length > 0) {
      await sql`delete from gallery_image where id = any(${existingIds}::uuid[])`;
    }
    if (existingPaths.length > 0) {
      await deleteObjects(existingPaths);
    }

    await sql`
      insert into gallery_image (restaurant_id, storage_path, caption, sort_order)
      values (${restaurant.id}::uuid, ${storage_path}, ${caption}, ${slot})
    `;
    revalidateAdmin();
    return;
  }

  for (let index = 0; index < images.length; index += 1) {
    const image = images[index];
    const storage_path = await uploadImage(area, image);
    if (!storage_path) throw new Error("Image is required.");
    await sql`
      insert into gallery_image (restaurant_id, storage_path, caption, sort_order)
      values (${restaurant.id}::uuid, ${storage_path}, ${caption}, ${sortOrder + index})
    `;
  }
  revalidateAdmin();
}

export async function updateGalleryImage(formData: FormData) {
  await getAdminClient();
  const sql = requireSql();
  const id = text(formData, "id");
  const currentPath = nullableText(formData, "current_storage_path");
  if (!id) throw new Error("Image id is required.");

  const uploadedPath = await uploadImage(
    galleryFolderFromPath(currentPath),
    formData.get("image"),
  );
  await sql`
    update gallery_image
    set
      storage_path = ${uploadedPath ?? currentPath},
      caption = ${nullableText(formData, "caption")},
      sort_order = ${intValue(formData, "sort_order")}
    where id = ${id}::uuid
  `;
  revalidateAdmin();
}

export async function deleteGalleryImage(formData: FormData) {
  await getAdminClient();
  const sql = requireSql();
  const id = text(formData, "id");
  const storagePath = nullableText(formData, "storage_path");
  if (!id) throw new Error("Image id is required.");

  await sql`delete from gallery_image where id = ${id}::uuid`;
  if (storagePath) {
    await deleteObject(storagePath);
  }
  revalidateAdmin();
}

export async function updateRestaurantSettings(formData: FormData) {
  await getAdminClient();
  const restaurant = await getRestaurant();
  const sql = requireSql();
  const name = text(formData, "name");
  if (!name) throw new Error("Restaurant name is required.");
  const uploadedAboutImagePath = await uploadImage(
    "about",
    formData.get("about_image"),
  );
  const uploadedAboutDetailImagePath = await uploadImage(
    "about",
    formData.get("about_detail_image"),
  );

  await sql`
    update restaurant
    set
      name = ${name},
      tagline = ${nullableText(formData, "tagline")},
      story = ${nullableText(formData, "story")},
      phone = ${nullableText(formData, "phone")},
      email = ${nullableText(formData, "email")},
      address_line = ${nullableText(formData, "address_line")},
      city = ${nullableText(formData, "city")},
      postal_code = ${nullableText(formData, "postal_code")},
      country = ${nullableText(formData, "country") ?? "Germany"},
      maps_url = ${nullableText(formData, "maps_url")},
      social_instagram = ${nullableText(formData, "social_instagram")},
      social_facebook = ${nullableText(formData, "social_facebook")},
      impressum_content = ${nullableText(formData, "impressum_content")},
      datenschutz_content = ${nullableText(formData, "datenschutz_content")},
      show_notices = ${selected(formData, "show_notices")},
      show_daily_menu = ${selected(formData, "show_daily_menu")},
      about_image_path = ${uploadedAboutImagePath ?? restaurant.about_image_path},
      about_detail_image_path = ${
        uploadedAboutDetailImagePath ?? restaurant.about_detail_image_path
      }
    where id = ${restaurant.id}::uuid
  `;
  if (uploadedAboutImagePath && restaurant.about_image_path) {
    await deleteObject(restaurant.about_image_path);
  }
  if (uploadedAboutDetailImagePath && restaurant.about_detail_image_path) {
    await deleteObject(restaurant.about_detail_image_path);
  }
  revalidateAdmin();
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
  const linkUrl = typeof link === "string" && link.trim() ? link.trim() : null;
  const isActive = formData.get("is_active") === "on";
  const uploaded: string[] = [];

  try {
    for (const file of files) {
      const path = promoPosterStoragePath(file.name);
      await uploadFile(path, file);
      uploaded.push(path);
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
      ? input.linkUrl.trim()
      : null;

  try {
    for (const storage_path of parsed.paths) {
      await sql`
        insert into promo_poster (restaurant_id, storage_path, link_url, is_active)
        values (
          ${restaurant.id}::uuid,
          ${storage_path},
          ${linkUrl},
          ${input.isActive === true}
        )
      `;
    }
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
      link_url = ${nullableText(formData, "link_url")},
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