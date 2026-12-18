import { firstRow, rowsAsArray, type Sql } from "@/lib/db";

export async function menuItemImagePathForRestaurant(
  sql: Sql,
  restaurantId: string,
  itemId: string,
) {
  return firstRow<{ image_path: string | null }>(
    await sql`
      select mi.image_path
      from menu_item mi
      inner join menu_category mc on mc.id = mi.category_id
      where mi.id = ${itemId}::uuid and mc.restaurant_id = ${restaurantId}::uuid
      limit 1
    `,
  )?.image_path ?? null;
}

export async function noticeImagePathForRestaurant(
  sql: Sql,
  restaurantId: string,
  noticeId: string,
) {
  return firstRow<{ image_path: string | null }>(
    await sql`
      select image_path from notice
      where id = ${noticeId}::uuid and restaurant_id = ${restaurantId}::uuid
      limit 1
    `,
  )?.image_path ?? null;
}

export async function galleryStoragePathForRestaurant(
  sql: Sql,
  restaurantId: string,
  imageId: string,
) {
  return firstRow<{ storage_path: string }>(
    await sql`
      select storage_path from gallery_image
      where id = ${imageId}::uuid and restaurant_id = ${restaurantId}::uuid
      limit 1
    `,
  )?.storage_path ?? null;
}

export async function galleryStoragePathsForRestaurant(
  sql: Sql,
  restaurantId: string,
  imageIds: string[],
) {
  if (imageIds.length === 0) return [];
  const rows = rowsAsArray<{ storage_path: string }>(
    await sql`
      select storage_path from gallery_image
      where restaurant_id = ${restaurantId}::uuid
        and id = any(${imageIds}::uuid[])
    `,
  );
  return rows.map((row) => row.storage_path);
}