import { firstRow, requireSql, rowsAsArray, type Sql } from "@/lib/db";
import { getRestaurant } from "@/lib/admin/data";
import { revalidateMenuPaths } from "@/lib/admin/menu-revalidate";
import {
  assertUniqueIds,
  sortOrdersFromOrderedIds,
  swapInOrderedIds,
} from "@/lib/admin/menu-reorder";
import {
  parsePriceToCents,
  parseVatRate,
} from "@/lib/ordering/validation";
import { isUuid } from "@/lib/validate-uuid";
import {
  applyMenuItemImagePatch,
  uploadMenuItemImageFromFile,
} from "@/lib/storage/menu-item-upload";
import { getMenuImageUrl } from "@/lib/storage/public-urls";
import { deleteObject } from "@/lib/storage/s3";

async function restaurantId() {
  const restaurant = await getRestaurant();
  return restaurant.id;
}

export function parseMenuPrice(input: unknown): number {
  if (typeof input === "number" && Number.isFinite(input)) {
    if (input < 0) throw new Error("Price cannot be negative.");
    return Math.round(input);
  }
  if (typeof input === "string") {
    return parsePriceToCents(input);
  }
  throw new Error("Price is required.");
}

async function syncMenuItemModifierGroups(
  menuItemId: string,
  groupIds: string[],
) {
  const sql = requireSql();
  const restId = await restaurantId();
  const uniqueIds = [...new Set(groupIds)];

  if (uniqueIds.length > 0) {
    for (const id of uniqueIds) {
      if (!isUuid(id)) throw new Error("Invalid modifier group id.");
    }
    const owned = await sql`
      select id
      from modifier_group
      where restaurant_id = ${restId}::uuid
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

async function assertCategoryOwned(categoryId: string) {
  const sql = requireSql();
  const restId = await restaurantId();
  const row = firstRow<{ id: string }>(
    await sql`
      select id from menu_category
      where id = ${categoryId}::uuid and restaurant_id = ${restId}::uuid
      limit 1
    `,
  );
  if (!row) throw new Error("Category not found.");
}

async function assertMenuItemOwned(itemId: string) {
  const sql = requireSql();
  const restId = await restaurantId();
  const row = firstRow<{ id: string }>(
    await sql`
      select mi.id
      from menu_item mi
      inner join menu_category mc on mc.id = mi.category_id
      where mi.id = ${itemId}::uuid and mc.restaurant_id = ${restId}::uuid
      limit 1
    `,
  );
  if (!row) throw new Error("Menu item not found.");
}

async function nextItemSortOrder(sql: Sql, categoryId: string) {
  const row = firstRow<{ next: number }>(
    await sql`
      select coalesce(max(sort_order), 0) + 1 as next
      from menu_item
      where category_id = ${categoryId}::uuid
    `,
  );
  return row?.next ?? 1;
}

async function nextCategorySortOrder(sql: Sql, restId: string) {
  const row = firstRow<{ next: number }>(
    await sql`
      select coalesce(max(sort_order), 0) + 1 as next
      from menu_category
      where restaurant_id = ${restId}::uuid
    `,
  );
  return row?.next ?? 1;
}

async function applyCategorySortOrders(orderedIds: string[]) {
  assertUniqueIds(orderedIds);
  const sql = requireSql();
  const restId = await restaurantId();
  const assignments = sortOrdersFromOrderedIds(orderedIds);

  await sql.transaction((txn) => {
    const queries = assignments.map(
      ({ id, sort_order }) => txn`
        update menu_category
        set sort_order = ${sort_order}
        where id = ${id}::uuid and restaurant_id = ${restId}::uuid
      `,
    );
    return queries;
  });
}

async function applyItemSortOrders(orderedIds: string[], categoryId: string) {
  assertUniqueIds(orderedIds);
  const sql = requireSql();
  const restId = await restaurantId();
  await assertCategoryOwned(categoryId);

  const rows = rowsAsArray<{ id: string }>(
    await sql`
      select mi.id
      from menu_item mi
      inner join menu_category mc on mc.id = mi.category_id
      where mi.category_id = ${categoryId}::uuid
        and mc.restaurant_id = ${restId}::uuid
      order by mi.sort_order asc, mi.name asc
    `,
  );
  const expected = new Set(rows.map((r) => r.id));
  if (
    expected.size !== orderedIds.length ||
    orderedIds.some((id) => !expected.has(id))
  ) {
    throw new Error("Reorder list does not match category items.");
  }

  const assignments = sortOrdersFromOrderedIds(orderedIds);
  await sql.transaction((txn) => {
    const queries = assignments.map(
      ({ id, sort_order }) => txn`
        update menu_item set sort_order = ${sort_order}
        where id = ${id}::uuid and category_id = ${categoryId}::uuid
      `,
    );
    return queries;
  });
}

export type CreateMenuItemInput = {
  category_id: string;
  name: string;
  description?: string | null;
  item_number?: string | null;
  price_cents?: number;
  price?: string;
  vat_rate?: number;
  is_available?: boolean;
  is_featured?: boolean;
  is_pickup_available?: boolean;
  is_delivery_available?: boolean;
  allergens?: string | null;
  additives?: string | null;
  modifier_group_ids?: string[];
  image?: File | null;
};

async function deleteStoredImageIfSafe(path: string | null) {
  if (!path) return;
  try {
    await deleteObject(path);
  } catch {
    /* storage delete is best-effort */
  }
}

export async function createMenuItemRecord(input: CreateMenuItemInput) {
  if (!isUuid(input.category_id)) throw new Error("Invalid category id.");
  const name = input.name?.trim();
  if (!name) throw new Error("Item name is required.");
  await assertCategoryOwned(input.category_id);

  const price_cents =
    input.price_cents !== undefined
      ? parseMenuPrice(input.price_cents)
      : parseMenuPrice(input.price ?? "");

  const vat_rate =
    input.vat_rate !== undefined
      ? parseVatRate(Math.round(input.vat_rate))
      : 7;

  const sql = requireSql();
  const sort_order = await nextItemSortOrder(sql, input.category_id);

  let image_path: string | null = null;
  if (input.image && input.image.size > 0) {
    image_path = await uploadMenuItemImageFromFile(input.image);
  }

  const inserted = await sql`
    insert into menu_item (
      category_id, name, description, price_cents, image_path,
      is_available, is_featured, sort_order, item_number, allergens, additives,
      vat_rate, is_pickup_available, is_delivery_available
    )
    values (
      ${input.category_id}::uuid,
      ${name},
      ${input.description?.trim() || null},
      ${price_cents},
      ${image_path},
      ${input.is_available ?? true},
      ${input.is_featured ?? false},
      ${sort_order},
      ${input.item_number?.trim() || null},
      ${input.allergens?.trim() || null},
      ${input.additives?.trim() || null},
      ${vat_rate},
      ${input.is_pickup_available ?? true},
      ${input.is_delivery_available ?? true}
    )
    returning id
  `;
  const id = firstRow<{ id: string }>(inserted)?.id;
  if (!id) throw new Error("Failed to create item.");
  if (input.modifier_group_ids) {
    await syncMenuItemModifierGroups(id, input.modifier_group_ids);
  }
  revalidateMenuPaths();
  return {
    id,
    image_path,
    imageUrl: getMenuImageUrl(image_path),
  };
}

export type PatchMenuItemInput = Partial<{
  category_id: string;
  name: string;
  description: string | null;
  item_number: string | null;
  price_cents: number;
  price: string;
  vat_rate: number;
  is_available: boolean;
  is_featured: boolean;
  is_pickup_available: boolean;
  is_delivery_available: boolean;
  allergens: string | null;
  additives: string | null;
  modifier_group_ids: string[];
}>;

export type MenuItemImageUploadOptions = {
  file?: File | null;
  clear?: boolean;
};

export async function patchMenuItemRecord(
  itemId: string,
  patch: PatchMenuItemInput,
  imageOptions?: MenuItemImageUploadOptions,
) {
  if (!isUuid(itemId)) throw new Error("Invalid item id.");
  await assertMenuItemOwned(itemId);

  const sql = requireSql();
  const current = firstRow<{
    category_id: string;
    name: string;
    description: string | null;
    price_cents: number;
    image_path: string | null;
    item_number: string | null;
    allergens: string | null;
    additives: string | null;
    vat_rate: number;
    is_available: boolean;
    is_featured: boolean;
    is_pickup_available: boolean;
    is_delivery_available: boolean;
  }>(
    await sql`
      select
        category_id, name, description, price_cents, image_path, item_number,
        allergens, additives, vat_rate, is_available, is_featured,
        is_pickup_available, is_delivery_available
      from menu_item where id = ${itemId}::uuid
    `,
  );
  if (!current) throw new Error("Menu item not found.");

  let image_path = current.image_path;
  if (imageOptions !== undefined) {
    const { nextPath, deleteStoredPath } = await applyMenuItemImagePatch({
      storedPath: current.image_path,
      file: imageOptions.file ?? null,
      clear: imageOptions.clear === true,
    });
    image_path = nextPath;
    if (deleteStoredPath && deleteStoredPath !== nextPath) {
      await deleteStoredImageIfSafe(deleteStoredPath);
    }
  }

  let category_id = current.category_id;
  if (patch.category_id !== undefined) {
    if (!isUuid(patch.category_id)) throw new Error("Invalid category id.");
    await assertCategoryOwned(patch.category_id);
    category_id = patch.category_id;
  }

  const name =
    patch.name !== undefined ? patch.name.trim() : current.name;
  if (!name) throw new Error("Item name is required.");

  let price_cents = current.price_cents;
  if (patch.price_cents !== undefined) {
    price_cents = parseMenuPrice(patch.price_cents);
  } else if (patch.price !== undefined) {
    price_cents = parseMenuPrice(patch.price);
  }

  let vat_rate = current.vat_rate;
  if (patch.vat_rate !== undefined) {
    vat_rate = parseVatRate(Math.round(patch.vat_rate));
  }

  await sql`
    update menu_item
    set
      category_id = ${category_id}::uuid,
      name = ${name},
      description = ${
        patch.description !== undefined
          ? patch.description?.trim() || null
          : current.description
      },
      price_cents = ${price_cents},
      image_path = ${
        imageOptions !== undefined ? image_path : current.image_path
      },
      item_number = ${
        patch.item_number !== undefined
          ? patch.item_number?.trim() || null
          : current.item_number
      },
      allergens = ${
        patch.allergens !== undefined
          ? patch.allergens?.trim() || null
          : current.allergens
      },
      additives = ${
        patch.additives !== undefined
          ? patch.additives?.trim() || null
          : current.additives
      },
      vat_rate = ${vat_rate},
      is_available = ${patch.is_available ?? current.is_available},
      is_featured = ${patch.is_featured ?? current.is_featured},
      is_pickup_available = ${
        patch.is_pickup_available ?? current.is_pickup_available
      },
      is_delivery_available = ${
        patch.is_delivery_available ?? current.is_delivery_available
      }
    where id = ${itemId}::uuid
  `;

  if (patch.modifier_group_ids) {
    await syncMenuItemModifierGroups(itemId, patch.modifier_group_ids);
  }

  revalidateMenuPaths();
  const resolvedImagePath =
    imageOptions !== undefined ? image_path : current.image_path;
  return {
    id: itemId,
    price_cents,
    is_available: patch.is_available ?? current.is_available,
    image_path: resolvedImagePath,
    imageUrl: getMenuImageUrl(resolvedImagePath),
  };
}

export async function deleteMenuItemRecord(itemId: string) {
  if (!isUuid(itemId)) throw new Error("Invalid item id.");
  await assertMenuItemOwned(itemId);
  const sql = requireSql();
  const row = firstRow<{ image_path: string | null }>(
    await sql`
      select image_path from menu_item where id = ${itemId}::uuid
    `,
  );
  await sql`delete from menu_item where id = ${itemId}::uuid`;
  if (row?.image_path) {
    await deleteObject(row.image_path);
  }
  revalidateMenuPaths();
}

export type ReorderInput =
  | { type: "category"; orderedIds: string[] }
  | { type: "item"; categoryId: string; orderedIds: string[] }
  | {
      type: "item";
      categoryId: string;
      id: string;
      direction: "up" | "down";
    }
  | { type: "category"; id: string; direction: "up" | "down" };

export async function reorderMenuRecord(input: ReorderInput) {
  const sql = requireSql();
  const restId = await restaurantId();

  if (input.type === "category") {
    let orderedIds: string[];
    if ("orderedIds" in input && input.orderedIds) {
      orderedIds = input.orderedIds;
    } else if ("id" in input && "direction" in input) {
      const rows = rowsAsArray<{ id: string }>(
        await sql`
          select id from menu_category
          where restaurant_id = ${restId}::uuid
          order by sort_order asc, name asc
        `,
      );
      const current = rows.map((r) => r.id);
      const next = swapInOrderedIds(current, input.id, input.direction);
      if (!next) return;
      orderedIds = next;
    } else {
      throw new Error("Invalid category reorder payload.");
    }
    for (const id of orderedIds) {
      if (!isUuid(id)) throw new Error("Invalid category id.");
    }
    await applyCategorySortOrders(orderedIds);
    revalidateMenuPaths();
    return { orderedIds };
  }

  if (input.type === "item") {
    if (!isUuid(input.categoryId)) throw new Error("Invalid category id.");
    await assertCategoryOwned(input.categoryId);

    let orderedIds: string[];
    if ("orderedIds" in input && input.orderedIds) {
      orderedIds = input.orderedIds;
    } else if ("id" in input && "direction" in input) {
      const rows = rowsAsArray<{ id: string }>(
        await sql`
          select id from menu_item
          where category_id = ${input.categoryId}::uuid
          order by sort_order asc, name asc
        `,
      );
      const current = rows.map((r) => r.id);
      const next = swapInOrderedIds(current, input.id, input.direction);
      if (!next) return { orderedIds: current };
      orderedIds = next;
    } else {
      throw new Error("Invalid item reorder payload.");
    }
    for (const id of orderedIds) {
      if (!isUuid(id)) throw new Error("Invalid item id.");
    }
    await applyItemSortOrders(orderedIds, input.categoryId);
    revalidateMenuPaths();
    return { orderedIds };
  }

  throw new Error("Invalid reorder type.");
}

export async function createCategoryRecord(input: {
  name: string;
  description?: string | null;
}) {
  const name = input.name?.trim();
  if (!name) throw new Error("Category name is required.");
  const sql = requireSql();
  const restId = await restaurantId();
  const sort_order = await nextCategorySortOrder(sql, restId);
  const inserted = await sql`
    insert into menu_category (restaurant_id, name, description, sort_order)
    values (
      ${restId}::uuid,
      ${name},
      ${input.description?.trim() || null},
      ${sort_order}
    )
    returning id, name, description, sort_order
  `;
  const row = firstRow<{
    id: string;
    name: string;
    description: string | null;
    sort_order: number;
  }>(inserted);
  if (!row) throw new Error("Failed to create category.");
  revalidateMenuPaths();
  return row;
}

export async function patchCategoryRecord(
  categoryId: string,
  input: { name?: string; description?: string | null },
) {
  if (!isUuid(categoryId)) throw new Error("Invalid category id.");
  await assertCategoryOwned(categoryId);
  const sql = requireSql();
  const current = firstRow<{
    name: string;
    description: string | null;
  }>(
    await sql`
      select name, description from menu_category where id = ${categoryId}::uuid
    `,
  );
  if (!current) throw new Error("Category not found.");

  const name =
    input.name !== undefined ? input.name.trim() : current.name;
  if (!name) throw new Error("Category name is required.");

  await sql`
    update menu_category
    set
      name = ${name},
      description = ${
        input.description !== undefined
          ? input.description?.trim() || null
          : current.description
      }
    where id = ${categoryId}::uuid
  `;
  revalidateMenuPaths();
  return { id: categoryId, name };
}

export async function deleteCategoryRecord(categoryId: string) {
  if (!isUuid(categoryId)) throw new Error("Invalid category id.");
  await assertCategoryOwned(categoryId);
  const sql = requireSql();
  await sql`delete from menu_category where id = ${categoryId}::uuid`;
  revalidateMenuPaths();
}