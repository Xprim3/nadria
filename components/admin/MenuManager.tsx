"use client";

import { MenuAdminTabs } from "@/components/admin/MenuAdminTabs";
import {
  AdminButton,
  AdminDividedList,
  AdminDividedListItem,
  AdminEmptyState,
  AdminModal,
  AdminModalActions,
  AdminSection,
  AdminToggle,
  Field,
  adminFormGrid,
  inputClass,
  selectClass,
  textareaClass,
} from "@/components/admin/ui";
import { swapInOrderedIds } from "@/lib/admin/menu-reorder";
import { centsToEuroInput } from "@/lib/admin/euro";
import type { Category, MenuItemWithCategory } from "@/lib/admin/data";
import Image from "@/components/AppImage";
import { formatPriceCentsDe } from "@/lib/format";
import type { ReactNode } from "react";
import { useCallback, useEffect, useMemo, useState } from "react";

const DISH_IMAGE_ACCEPT =
  "image/jpeg,image/png,image/webp,image/avif";

function IconChevron({
  direction,
  className,
}: {
  direction: "up" | "down";
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      className={className}
      aria-hidden
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d={direction === "up" ? "m6 14 6-6 6 6" : "m6 10 6 6 6-6"}
      />
    </svg>
  );
}

function IconPencil({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      className={className}
      aria-hidden
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M16.862 4.487a2.1 2.1 0 1 1 2.97 2.97L8.25 19.04 4 20l.96-4.25 11.902-11.263Z"
      />
    </svg>
  );
}

export type MenuManagerData = {
  categories: Category[];
  items: MenuItemWithCategory[];
  modifierGroups: { id: string; name: string }[];
  itemModifierGroupIds: Record<string, string[]>;
};

async function menuJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) throw new Error(data.error ?? "Request failed");
  return data as T;
}

async function menuMultipart<T>(
  path: string,
  formData: FormData,
  method: "POST" | "PATCH",
): Promise<T> {
  const res = await fetch(path, { method, body: formData });
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) throw new Error(data.error ?? "Request failed");
  return data as T;
}

type DishImageFormState = {
  file: File | null;
  previewUrl: string | null;
  clearImage: boolean;
  existingUrl: string | null;
};

function emptyDishImageState(): DishImageFormState {
  return {
    file: null,
    previewUrl: null,
    clearImage: false,
    existingUrl: null,
  };
}

function dishImageStateFromItem(item: MenuItemWithCategory): DishImageFormState {
  return {
    file: null,
    previewUrl: null,
    clearImage: false,
    existingUrl: item.imageUrl,
  };
}

function revokePreviewUrl(url: string | null) {
  if (url?.startsWith("blob:")) {
    URL.revokeObjectURL(url);
  }
}

function appendDishFormFields(
  formData: FormData,
  form: ItemFormState,
  image: DishImageFormState,
) {
  formData.set("category_id", form.category_id);
  formData.set("name", form.name);
  formData.set("item_number", form.item_number);
  formData.set("price", form.price);
  formData.set("description", form.description);
  formData.set("vat_rate", String(form.vat_rate));
  formData.set("clear_image", image.clearImage ? "true" : "false");
  formData.set("modifier_group_ids_present", "1");
  for (const groupId of form.modifier_group_ids) {
    formData.append("modifier_group_ids", groupId);
  }
  if (image.file) {
    formData.set("image", image.file);
  }
}

type ItemFormState = {
  category_id: string;
  name: string;
  item_number: string;
  price: string;
  description: string;
  vat_rate: 7 | 19;
  modifier_group_ids: string[];
};

function emptyItemForm(categories: Category[]): ItemFormState {
  return {
    category_id: categories[0]?.id ?? "",
    name: "",
    item_number: "",
    price: "",
    description: "",
    vat_rate: 7,
    modifier_group_ids: [],
  };
}

function itemToForm(
  item: MenuItemWithCategory,
  modifierIds: string[],
): ItemFormState {
  return {
    category_id: item.category_id,
    name: item.name,
    item_number: item.item_number ?? "",
    price: centsToEuroInput(item.price_cents),
    description: item.description ?? "",
    vat_rate: item.vat_rate === 19 ? 19 : 7,
    modifier_group_ids: modifierIds,
  };
}

export function MenuManager({
  initial,
  modifiersPanel,
  pdfsPanel,
}: {
  initial: MenuManagerData;
  modifiersPanel: ReactNode;
  pdfsPanel: ReactNode;
}) {
  const [categories, setCategories] = useState(initial.categories);
  const [items, setItems] = useState(initial.items);
  const [modifierMap, setModifierMap] = useState(initial.itemModifierGroupIds);

  const sortedCategories = useMemo(
    () => [...categories].sort((a, b) => a.sort_order - b.sort_order),
    [categories],
  );

  const itemsPanel =
    categories.length === 0 ? (
      <AdminSection
        title="Menu items"
        description="Add at least one category before creating dishes."
      >
        <AdminEmptyState
          title="Categories required"
          description="Open the Categories tab and create your first group."
        />
      </AdminSection>
    ) : (
      <ItemsTab
        categories={sortedCategories}
        items={items}
        setItems={setItems}
        modifierGroups={initial.modifierGroups}
        modifierMap={modifierMap}
        setModifierMap={setModifierMap}
      />
    );

  const categoriesPanel = (
    <CategoriesTab
      categories={sortedCategories}
      items={items}
      setCategories={setCategories}
      setItems={setItems}
    />
  );

  return (
    <MenuAdminTabs
      itemsPanel={itemsPanel}
      categoriesPanel={categoriesPanel}
      modifiersPanel={modifiersPanel}
      pdfsPanel={pdfsPanel}
    />
  );
}

function ItemsTab({
  categories,
  items,
  setItems,
  modifierGroups,
  modifierMap,
  setModifierMap,
}: {
  categories: Category[];
  items: MenuItemWithCategory[];
  setItems: React.Dispatch<React.SetStateAction<MenuItemWithCategory[]>>;
  modifierGroups: { id: string; name: string }[];
  modifierMap: Record<string, string[]>;
  setModifierMap: React.Dispatch<
    React.SetStateAction<Record<string, string[]>>
  >;
}) {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [addOpen, setAddOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<ItemFormState>(() =>
    emptyItemForm(categories),
  );
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [dishImage, setDishImage] = useState<DishImageFormState>(() =>
    emptyDishImageState(),
  );

  useEffect(() => {
    return () => revokePreviewUrl(dishImage.previewUrl);
  }, [dishImage.previewUrl]);

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of items) {
      map.set(item.category_id, (map.get(item.category_id) ?? 0) + 1);
    }
    return map;
  }, [items]);

  const needle = search.trim().toLowerCase();

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (categoryFilter !== "all" && item.category_id !== categoryFilter) {
        return false;
      }
      if (!needle) return true;
      const hay = [
        item.name,
        item.item_number ?? "",
        item.description ?? "",
        item.categoryName,
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(needle);
    });
  }, [items, categoryFilter, needle]);

  const groupsToRender = useMemo(() => {
    if (categoryFilter !== "all") {
      return [
        {
          categoryId: categoryFilter,
          title:
            categories.find((c) => c.id === categoryFilter)?.name ?? "Category",
          list: filteredItems
            .filter((i) => i.category_id === categoryFilter)
            .sort((a, b) => a.sort_order - b.sort_order),
        },
      ];
    }
    return categories
      .map((category) => ({
        categoryId: category.id,
        title: category.name,
        list: filteredItems
          .filter((i) => i.category_id === category.id)
          .sort((a, b) => a.sort_order - b.sort_order),
      }))
      .filter((group) => group.list.length > 0);
  }, [categoryFilter, categories, filteredItems]);

  const openAdd = () => {
    setForm(emptyItemForm(categories));
    setDishImage(emptyDishImageState());
    setFormError(null);
    setDeleteConfirm(false);
    setAddOpen(true);
  };

  const openEdit = (item: MenuItemWithCategory) => {
    setForm(itemToForm(item, modifierMap[item.id] ?? []));
    setDishImage(dishImageStateFromItem(item));
    setFormError(null);
    setDeleteConfirm(false);
    setEditId(item.id);
  };

  const closeModals = () => {
    setAddOpen(false);
    setEditId(null);
    setDeleteConfirm(false);
    setFormError(null);
    setDishImage((prev) => {
      revokePreviewUrl(prev.previewUrl);
      return emptyDishImageState();
    });
  };

  const submitCreate = async () => {
    setSaving(true);
    setFormError(null);
    try {
      const formData = new FormData();
      appendDishFormFields(formData, form, dishImage);
      const result = await menuMultipart<{
        id: string;
        image_path: string | null;
        imageUrl: string | null;
      }>("/api/admin/menu/items", formData, "POST");
      const category = categories.find((c) => c.id === form.category_id);
      const maxOrder =
        items
          .filter((i) => i.category_id === form.category_id)
          .reduce((m, i) => Math.max(m, i.sort_order), 0) + 1;
      const priceCents = Math.round(
        Number.parseFloat(form.price.replace(",", ".")) * 100,
      );
      const newItem: MenuItemWithCategory = {
        id: result.id,
        category_id: form.category_id,
        name: form.name.trim(),
        description: form.description.trim() || null,
        price_cents: Number.isFinite(priceCents) ? priceCents : 0,
        image_path: result.image_path,
        imageUrl: result.imageUrl,
        is_available: true,
        is_featured: false,
        sort_order: maxOrder,
        item_number: form.item_number.trim() || null,
        allergens: null,
        additives: null,
        vat_rate: form.vat_rate,
        is_pickup_available: true,
        is_delivery_available: true,
        categoryName: category?.name ?? "",
      };
      setItems((prev) => [...prev, newItem]);
      setModifierMap((prev) => ({
        ...prev,
        [result.id]: form.modifier_group_ids,
      }));
      closeModals();
    } catch (e) {
      setFormError(e instanceof Error ? e.message : "Could not add dish.");
    } finally {
      setSaving(false);
    }
  };

  const submitEdit = async () => {
    if (!editId) return;
    setSaving(true);
    setFormError(null);
    try {
      const formData = new FormData();
      appendDishFormFields(formData, form, dishImage);
      const result = await menuMultipart<{
        image_path: string | null;
        imageUrl: string | null;
      }>(`/api/admin/menu/items/${editId}`, formData, "PATCH");
      const category = categories.find((c) => c.id === form.category_id);
      setItems((prev) =>
        prev.map((item) => {
          if (item.id !== editId) return item;
          const priceCents = Math.round(
            Number.parseFloat(form.price.replace(",", ".")) * 100,
          );
          return {
            ...item,
            category_id: form.category_id,
            categoryName: category?.name ?? item.categoryName,
            name: form.name.trim(),
            item_number: form.item_number.trim() || null,
            description: form.description.trim() || null,
            price_cents: Number.isFinite(priceCents)
              ? priceCents
              : item.price_cents,
            vat_rate: form.vat_rate,
            image_path: result.image_path,
            imageUrl: result.imageUrl,
          };
        }),
      );
      setModifierMap((prev) => ({
        ...prev,
        [editId]: form.modifier_group_ids,
      }));
      closeModals();
    } catch (e) {
      setFormError(e instanceof Error ? e.message : "Could not save dish.");
    } finally {
      setSaving(false);
    }
  };

  const submitDelete = async () => {
    if (!editId) return;
    setSaving(true);
    setFormError(null);
    try {
      await menuJson(`/api/admin/menu/items/${editId}`, { method: "DELETE" });
      setItems((prev) => prev.filter((i) => i.id !== editId));
      setModifierMap((prev) => {
        const next = { ...prev };
        delete next[editId];
        return next;
      });
      closeModals();
    } catch (e) {
      setFormError(e instanceof Error ? e.message : "Could not delete dish.");
    } finally {
      setSaving(false);
    }
  };

  const reorderItem = useCallback(
    async (categoryId: string, itemId: string, direction: "up" | "down") => {
      const inCategory = items
        .filter((i) => i.category_id === categoryId)
        .sort((a, b) => a.sort_order - b.sort_order);
      const ids = inCategory.map((i) => i.id);
      const nextIds = swapInOrderedIds(ids, itemId, direction);
      if (!nextIds) return;

      const previous = items;
      const orderMap = new Map(nextIds.map((id, index) => [id, index + 1]));
      setItems((prev) =>
        [...prev]
          .map((item) =>
            orderMap.has(item.id)
              ? { ...item, sort_order: orderMap.get(item.id)! }
              : item,
          )
          .sort((a, b) => a.sort_order - b.sort_order),
      );

      try {
        await menuJson("/api/admin/menu/reorder", {
          method: "POST",
          body: JSON.stringify({
            type: "item",
            categoryId,
            orderedIds: nextIds,
          }),
        });
      } catch {
        setItems(previous);
      }
    },
    [items, setItems],
  );

  const dishFormBody = (showDelete: boolean) => (
    <>
      <ItemFormFields
        form={form}
        setForm={setForm}
        categories={categories}
        modifierGroups={modifierGroups}
        dishImage={dishImage}
        setDishImage={setDishImage}
      />
      {formError ? (
        <p className="mt-3 text-sm text-[#9f1239]" role="alert">
          {formError}
        </p>
      ) : null}
      {showDelete ? (
        <div className="mt-6 border-t border-[#e7e5e4] pt-4">
          {deleteConfirm ? (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <p className="text-sm text-[#57534e]">
                Delete this dish permanently?
              </p>
              <AdminButton
                variant="danger"
                type="button"
                disabled={saving}
                onClick={submitDelete}
              >
                Yes, delete
              </AdminButton>
              <AdminButton
                variant="secondary"
                type="button"
                onClick={() => setDeleteConfirm(false)}
              >
                Cancel
              </AdminButton>
            </div>
          ) : (
            <AdminButton
              variant="dangerSoft"
              type="button"
              onClick={() => setDeleteConfirm(true)}
            >
              Delete dish
            </AdminButton>
          )}
        </div>
      ) : null}
    </>
  );

  return (
    <>
      <AdminSection
        title="Menu items"
        description="Search, filter, reorder, and update prices in a few taps."
        actions={
          <AdminButton variant="primary" type="button" onClick={openAdd}>
            + Add dish
          </AdminButton>
        }
      >
        <div className="mb-4 flex flex-col gap-3">
          <input
            type="search"
            className={inputClass}
            placeholder="Search dishes…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
            <CategoryPill
              active={categoryFilter === "all"}
              onClick={() => setCategoryFilter("all")}
              label={`All (${items.length})`}
            />
            {categories.map((category) => (
              <CategoryPill
                key={category.id}
                active={categoryFilter === category.id}
                onClick={() => setCategoryFilter(category.id)}
                label={`${category.name} (${counts.get(category.id) ?? 0})`}
              />
            ))}
          </div>
        </div>

        {groupsToRender.length === 0 ? (
          <AdminEmptyState
            title={items.length === 0 ? "No dishes yet" : "No matches"}
            description={
              items.length === 0
                ? "Tap Add dish to create your first item."
                : "Try another search or category filter."
            }
          />
        ) : (
          <div className="space-y-6">
            {groupsToRender.map((group) => (
              <div key={group.categoryId}>
                {categoryFilter === "all" ? (
                  <h3 className="mb-2 text-sm font-semibold text-[#1c1917]">
                    {group.title}
                  </h3>
                ) : null}
                <div className="mb-1 hidden px-5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#78716c] sm:grid sm:grid-cols-[4.75rem_minmax(0,1fr)_11.5rem_3.5rem_4.75rem] sm:items-center sm:gap-x-3">
                  <span>Order</span>
                  <span>Dish</span>
                  <span className="text-right">Price</span>
                  <span className="text-center">Menu</span>
                  <span className="sr-only">Edit</span>
                </div>
                <AdminDividedList>
                  {group.list.map((item, index) => (
                    <AdminDividedListItem key={item.id} className="py-3 sm:py-3">
                      <DishRow
                        item={item}
                        modifierCount={
                          (modifierMap[item.id] ?? []).length
                        }
                        isFirst={index === 0}
                        isLast={index === group.list.length - 1}
                        onMove={(dir) =>
                          reorderItem(group.categoryId, item.id, dir)
                        }
                        onEdit={() => openEdit(item)}
                        onToggleAvailable={async (next) => {
                          const prev = items;
                          setItems((all) =>
                            all.map((row) =>
                              row.id === item.id
                                ? { ...row, is_available: next }
                                : row,
                            ),
                          );
                          try {
                            await menuJson(`/api/admin/menu/items/${item.id}`, {
                              method: "PATCH",
                              body: JSON.stringify({ is_available: next }),
                            });
                          } catch {
                            setItems(prev);
                          }
                        }}
                        onPriceSaved={(cents) => {
                          setItems((all) =>
                            all.map((row) =>
                              row.id === item.id
                                ? { ...row, price_cents: cents }
                                : row,
                            ),
                          );
                        }}
                      />
                    </AdminDividedListItem>
                  ))}
                </AdminDividedList>
              </div>
            ))}
          </div>
        )}
      </AdminSection>

      <AdminModal
        open={addOpen}
        title="Add dish"
        onClose={closeModals}
        footer={
          <AdminModalActions
            onCancel={closeModals}
            onConfirm={submitCreate}
            confirmLabel={saving ? "Saving…" : "Save"}
            confirmDisabled={saving}
          />
        }
      >
        {dishFormBody(false)}
      </AdminModal>
      <AdminModal
        open={editId !== null}
        title="Edit dish"
        onClose={closeModals}
        footer={
          <AdminModalActions
            onCancel={closeModals}
            onConfirm={submitEdit}
            confirmLabel={saving ? "Saving…" : "Save"}
            confirmDisabled={saving}
          />
        }
      >
        {dishFormBody(true)}
      </AdminModal>
    </>
  );
}

function CategoryPill({
  active,
  label,
  onClick,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        "shrink-0 rounded-full px-3 py-2 text-sm font-medium touch-manipulation",
        "min-h-[44px]",
        active
          ? "bg-[#6e1919] text-white"
          : "border border-[#e7e5e4] bg-white text-[#57534e] hover:bg-stone-50",
      ].join(" ")}
    >
      {label}
    </button>
  );
}

function DishRow({
  item,
  modifierCount,
  isFirst,
  isLast,
  onMove,
  onEdit,
  onToggleAvailable,
  onPriceSaved,
}: {
  item: MenuItemWithCategory;
  modifierCount: number;
  isFirst: boolean;
  isLast: boolean;
  onMove: (direction: "up" | "down") => void;
  onEdit: () => void;
  onToggleAvailable: (next: boolean) => void | Promise<void>;
  onPriceSaved: (cents: number) => void;
}) {
  const [editingPrice, setEditingPrice] = useState(false);
  const [priceInput, setPriceInput] = useState("");
  const [priceBusy, setPriceBusy] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);

  const startPriceEdit = () => {
    setPriceInput(centsToEuroInput(item.price_cents));
    setEditingPrice(true);
  };

  const cancelPrice = () => {
    setEditingPrice(false);
    setPriceInput("");
  };

  const savePrice = async () => {
    setPriceBusy(true);
    try {
      const result = await menuJson<{ price_cents: number }>(
        `/api/admin/menu/items/${item.id}`,
        {
          method: "PATCH",
          body: JSON.stringify({ price: priceInput }),
        },
      );
      onPriceSaved(result.price_cents);
      setEditingPrice(false);
      setSavedFlash(true);
      window.setTimeout(() => setSavedFlash(false), 1500);
    } catch {
      /* keep editor open */
    } finally {
      setPriceBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-2 sm:grid sm:grid-cols-[4.75rem_minmax(0,1fr)_11.5rem_3.5rem_4.75rem] sm:items-center sm:gap-x-3">
      <ReorderControls
        className="hidden shrink-0 gap-1 sm:flex"
        isFirst={isFirst}
        isLast={isLast}
        onMove={onMove}
      />
      <div className="flex min-w-0 items-start gap-2 sm:items-center">
        {item.imageUrl ? (
          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-stone-100 sm:h-10 sm:w-10">
            <Image
              src={item.imageUrl}
              alt=""
              fill
              className="object-cover"
              sizes="48px"
            />
          </div>
        ) : null}
        <div className="min-w-0 flex-1">
          <p className="break-words text-sm font-semibold text-[#1c1917] sm:text-base">
            {item.item_number ? (
              <span className="tabular-nums text-[#57534e]">
                {item.item_number}{" "}
              </span>
            ) : null}
            {item.name}
            {modifierCount > 0 ? (
              <span className="ml-2 inline-flex rounded-md bg-[#f5f5f4] px-2 py-0.5 text-xs font-medium text-[#57534e]">
                {modifierCount} extra{modifierCount === 1 ? "" : "s"}
              </span>
            ) : null}
          </p>
          {item.description ? (
            <p className="line-clamp-2 text-xs leading-snug text-[#57534e] sm:truncate sm:text-sm sm:leading-normal sm:line-clamp-none">
              {item.description}
            </p>
          ) : null}
          {!item.is_available ? (
            <p className="text-xs font-medium text-[#9f1239]">Hidden on menu</p>
          ) : null}
        </div>
        <ReorderControls
          className="flex shrink-0 gap-1 sm:hidden"
          isFirst={isFirst}
          isLast={isLast}
          onMove={onMove}
        />
      </div>
      <div className="flex min-w-0 items-center gap-2 sm:contents">
        <div className="flex items-center gap-2 sm:justify-end">
          {editingPrice ? (
            <div className="flex items-center gap-1">
              <input
                className="w-24 max-w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-base tabular-nums text-[#1c1917] outline-none transition focus:border-[#6e1919] focus:ring-2 focus:ring-[#6e1919]/20 sm:py-2 sm:text-sm touch-manipulation"
                inputMode="decimal"
                value={priceInput}
                onChange={(e) => setPriceInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") void savePrice();
                  if (e.key === "Escape") cancelPrice();
                }}
                autoFocus
              />
              <IconAction
                label="Save price"
                onClick={() => void savePrice()}
                disabled={priceBusy}
              >
                ✓
              </IconAction>
              <IconAction label="Cancel" onClick={cancelPrice} disabled={priceBusy}>
                ×
              </IconAction>
            </div>
          ) : (
            <button
              type="button"
              onClick={startPriceEdit}
              className="min-h-9 rounded-lg border border-[#e7e5e4] bg-white px-2.5 text-sm font-semibold tabular-nums text-[#1c1917] hover:bg-stone-50 sm:min-h-9 sm:w-full sm:rounded-xl sm:border-transparent sm:bg-transparent sm:px-0 sm:text-right sm:text-base sm:hover:bg-stone-50"
            >
              {formatPriceCentsDe(item.price_cents)}
            </button>
          )}
          {savedFlash ? (
            <span className="text-xs font-medium text-[#15803d]">Saved</span>
          ) : null}
        </div>
        <AdminToggle
          checked={item.is_available}
          label={item.is_available ? "Visible on menu" : "Hidden on menu"}
          onChange={(next) => void onToggleAvailable(next)}
        />
        <button
          type="button"
          aria-label={`Edit ${item.name}`}
          onClick={onEdit}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-stone-300 bg-white text-stone-700 hover:bg-stone-50 sm:hidden"
        >
          <IconPencil className="h-4 w-4" />
        </button>
        <span className="hidden sm:inline-flex">
          <AdminButton variant="secondary" type="button" onClick={onEdit}>
            Edit
          </AdminButton>
        </span>
      </div>
    </div>
  );
}

function ReorderControls({
  className,
  isFirst,
  isLast,
  onMove,
}: {
  className?: string;
  isFirst: boolean;
  isLast: boolean;
  onMove: (direction: "up" | "down") => void;
}) {
  return (
    <div className={className}>
      <ReorderButton
        direction="up"
        disabled={isFirst}
        onClick={() => onMove("up")}
      />
      <ReorderButton
        direction="down"
        disabled={isLast}
        onClick={() => onMove("down")}
      />
    </div>
  );
}

function ReorderButton({
  direction,
  disabled,
  onClick,
}: {
  direction: "up" | "down";
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-label={direction === "up" ? "Move up" : "Move down"}
      className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#e7e5e4] text-[#57534e] hover:bg-stone-50 disabled:opacity-30"
    >
      <IconChevron direction={direction} className="h-4 w-4" />
    </button>
  );
}

function IconAction({
  children,
  label,
  onClick,
  disabled,
}: {
  children: ReactNode;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#e7e5e4] text-base font-semibold hover:bg-stone-50 disabled:opacity-50"
    >
      {children}
    </button>
  );
}

function ItemFormFields({
  form,
  setForm,
  categories,
  modifierGroups,
  dishImage,
  setDishImage,
}: {
  form: ItemFormState;
  setForm: React.Dispatch<React.SetStateAction<ItemFormState>>;
  categories: Category[];
  modifierGroups: { id: string; name: string }[];
  dishImage: DishImageFormState;
  setDishImage: React.Dispatch<React.SetStateAction<DishImageFormState>>;
}) {
  const toggleGroup = (id: string) => {
    setForm((prev) => {
      const set = new Set(prev.modifier_group_ids);
      if (set.has(id)) set.delete(id);
      else set.add(id);
      return { ...prev, modifier_group_ids: [...set] };
    });
  };

  return (
    <div className={adminFormGrid}>
      <Field label="Category">
        <select
          className={selectClass}
          value={form.category_id}
          onChange={(e) =>
            setForm((prev) => ({ ...prev, category_id: e.target.value }))
          }
          required
        >
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Item number">
        <input
          className={inputClass}
          value={form.item_number}
          onChange={(e) =>
            setForm((prev) => ({ ...prev, item_number: e.target.value }))
          }
          placeholder="201"
        />
      </Field>
      <Field label="Name">
        <input
          className={inputClass}
          value={form.name}
          onChange={(e) =>
            setForm((prev) => ({ ...prev, name: e.target.value }))
          }
          required
        />
      </Field>
      <Field label="Price (EUR)">
        <input
          className={inputClass}
          inputMode="decimal"
          value={form.price}
          onChange={(e) =>
            setForm((prev) => ({ ...prev, price: e.target.value }))
          }
          required
        />
      </Field>
      <div className="md:col-span-2">
        <Field label="Description">
          <textarea
            className={`${textareaClass} min-h-20`}
            value={form.description}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, description: e.target.value }))
            }
            rows={3}
          />
        </Field>
      </div>
      <div className="md:col-span-2">
        <DishImageField dishImage={dishImage} setDishImage={setDishImage} />
      </div>
      <Field label="VAT">
        <select
          className={selectClass}
          value={form.vat_rate}
          onChange={(e) =>
            setForm((prev) => ({
              ...prev,
              vat_rate: Number(e.target.value) === 19 ? 19 : 7,
            }))
          }
        >
          <option value={7}>7%</option>
          <option value={19}>19%</option>
        </select>
      </Field>
      {modifierGroups.length > 0 ? (
        <div className="md:col-span-2">
          <p className="mb-2 text-sm font-medium text-[#1c1917]">
            Modifier groups
          </p>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {modifierGroups.map((group) => (
              <label
                key={group.id}
                className="flex min-h-[44px] items-center gap-2 text-sm text-[#57534e]"
              >
                <input
                  type="checkbox"
                  checked={form.modifier_group_ids.includes(group.id)}
                  onChange={() => toggleGroup(group.id)}
                />
                {group.name}
              </label>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function DishImageField({
  dishImage,
  setDishImage,
}: {
  dishImage: DishImageFormState;
  setDishImage: React.Dispatch<React.SetStateAction<DishImageFormState>>;
}) {
  const displayUrl =
    dishImage.previewUrl ??
    (dishImage.clearImage ? null : dishImage.existingUrl);

  const onPickFile = (file: File | undefined) => {
    if (!file || file.size === 0) return;
    setDishImage((prev) => {
      revokePreviewUrl(prev.previewUrl);
      return {
        ...prev,
        file,
        previewUrl: URL.createObjectURL(file),
        clearImage: false,
      };
    });
  };

  const onRemove = () => {
    setDishImage((prev) => {
      revokePreviewUrl(prev.previewUrl);
      return {
        file: null,
        previewUrl: null,
        clearImage: true,
        existingUrl: prev.existingUrl,
      };
    });
  };

  return (
    <Field label="Dish photo">
      {displayUrl ? (
        <div className="mb-3 flex items-start gap-3">
          <div className="relative aspect-square h-32 w-32 shrink-0 overflow-hidden rounded-xl bg-stone-100">
            <Image
              src={displayUrl}
              alt="Dish preview"
              fill
              className="object-cover"
              sizes="128px"
              unoptimized={displayUrl.startsWith("blob:")}
            />
          </div>
          <div className="flex flex-col gap-2">
            <AdminButton variant="secondary" type="button" onClick={onRemove}>
              Remove photo
            </AdminButton>
            <p className="text-xs text-[#57534e]">
              Removing clears the photo when you save.
            </p>
          </div>
        </div>
      ) : null}
      <input
        className={inputClass}
        type="file"
        accept={DISH_IMAGE_ACCEPT}
        onChange={(e) => onPickFile(e.target.files?.[0])}
      />
      <p className="mt-1.5 text-xs text-[#57534e]">
        JPEG, PNG, WebP, or AVIF, up to 10 MB. Photos are optimized for mobile.
      </p>
    </Field>
  );
}

function CategoriesTab({
  categories,
  items,
  setCategories,
  setItems,
}: {
  categories: Category[];
  items: MenuItemWithCategory[];
  setCategories: React.Dispatch<React.SetStateAction<Category[]>>;
  setItems: React.Dispatch<React.SetStateAction<MenuItemWithCategory[]>>;
}) {
  const [addOpen, setAddOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState(false);

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of items) {
      map.set(item.category_id, (map.get(item.category_id) ?? 0) + 1);
    }
    return map;
  }, [items]);

  const openAdd = () => {
    setName("");
    setDescription("");
    setError(null);
    setAddOpen(true);
  };

  const openEdit = (category: Category) => {
    setName(category.name);
    setDescription(category.description ?? "");
    setError(null);
    setDeleteConfirm(false);
    setEditId(category.id);
  };

  const close = () => {
    setAddOpen(false);
    setEditId(null);
    setDeleteConfirm(false);
    setError(null);
  };

  const createCategory = async () => {
    setSaving(true);
    setError(null);
    try {
      const { category } = await menuJson<{
        category: Category;
      }>("/api/admin/menu/categories", {
        method: "POST",
        body: JSON.stringify({
          name,
          description: description || null,
        }),
      });
      setCategories((prev) =>
        [...prev, category].sort((a, b) => a.sort_order - b.sort_order),
      );
      close();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not add category.");
    } finally {
      setSaving(false);
    }
  };

  const saveCategory = async () => {
    if (!editId) return;
    setSaving(true);
    setError(null);
    try {
      await menuJson(`/api/admin/menu/categories/${editId}`, {
        method: "PATCH",
        body: JSON.stringify({
          name,
          description: description || null,
        }),
      });
      setCategories((prev) =>
        prev.map((c) =>
          c.id === editId
            ? {
                ...c,
                name: name.trim(),
                description: description.trim() || null,
              }
            : c,
        ),
      );
      setItems((prev) =>
        prev.map((item) =>
          item.category_id === editId
            ? { ...item, categoryName: name.trim() }
            : item,
        ),
      );
      close();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save category.");
    } finally {
      setSaving(false);
    }
  };

  const deleteCategory = async () => {
    if (!editId) return;
    setSaving(true);
    setError(null);
    try {
      await menuJson(`/api/admin/menu/categories/${editId}`, {
        method: "DELETE",
      });
      setCategories((prev) => prev.filter((c) => c.id !== editId));
      setItems((prev) => prev.filter((i) => i.category_id !== editId));
      close();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not delete category.");
    } finally {
      setSaving(false);
    }
  };

  const reorderCategory = async (
    categoryId: string,
    direction: "up" | "down",
  ) => {
    const ids = categories.map((c) => c.id);
    const nextIds = swapInOrderedIds(ids, categoryId, direction);
    if (!nextIds) return;
    const previous = categories;
    const orderMap = new Map(nextIds.map((id, index) => [id, index + 1]));
    setCategories((prev) =>
      [...prev]
        .map((c) =>
          orderMap.has(c.id) ? { ...c, sort_order: orderMap.get(c.id)! } : c,
        )
        .sort((a, b) => a.sort_order - b.sort_order),
    );
    try {
      await menuJson("/api/admin/menu/reorder", {
        method: "POST",
        body: JSON.stringify({ type: "category", orderedIds: nextIds }),
      });
    } catch {
      setCategories(previous);
    }
  };

  const categoryForm = (onSave: () => void, title: string, withDelete: boolean) => (
    <AdminModal
      open
      title={title}
      onClose={close}
      footer={
        <AdminModalActions
          onCancel={close}
          onConfirm={onSave}
          confirmLabel={saving ? "Saving…" : "Save"}
          confirmDisabled={saving}
        />
      }
    >
      <div className="space-y-4">
        <Field label="Name">
          <input
            className={inputClass}
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </Field>
        <Field label="Description">
          <textarea
            className={`${textareaClass} min-h-16`}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
          />
        </Field>
      </div>
      {error ? (
        <p className="mt-3 text-sm text-[#9f1239]" role="alert">
          {error}
        </p>
      ) : null}
      {withDelete ? (
        <div className="mt-6 border-t border-[#e7e5e4] pt-4">
          {deleteConfirm ? (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <p className="text-sm text-[#57534e]">
                Delete this category and all its dishes?
              </p>
              <AdminButton
                variant="danger"
                type="button"
                disabled={saving}
                onClick={deleteCategory}
              >
                Yes, delete
              </AdminButton>
              <AdminButton variant="secondary" type="button" onClick={() => setDeleteConfirm(false)}>
                Cancel
              </AdminButton>
            </div>
          ) : (
            <AdminButton
              variant="dangerSoft"
              type="button"
              onClick={() => setDeleteConfirm(true)}
            >
              Delete category
            </AdminButton>
          )}
        </div>
      ) : null}
    </AdminModal>
  );

  return (
    <>
      <AdminSection
        title="Categories"
        description="Reorder groups and rename them without touching sort numbers."
        actions={
          <AdminButton variant="primary" type="button" onClick={openAdd}>
            + Add category
          </AdminButton>
        }
      >
        {categories.length === 0 ? (
          <AdminEmptyState
            title="No categories yet"
            description="Add a category, then start adding dishes on the Items tab."
          />
        ) : (
          <AdminDividedList>
            {categories.map((category, index) => (
              <AdminDividedListItem key={category.id}>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 flex-1 items-start gap-2 sm:items-center">
                    <ReorderControls
                      className="hidden shrink-0 flex-col gap-1 sm:flex"
                      isFirst={index === 0}
                      isLast={index === categories.length - 1}
                      onMove={(dir) => reorderCategory(category.id, dir)}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="break-words font-semibold text-[#1c1917]">
                        {category.name}
                      </p>
                      <p className="text-sm text-[#57534e]">
                        {counts.get(category.id) ?? 0} dish
                        {(counts.get(category.id) ?? 0) === 1 ? "" : "es"}
                        {category.description
                          ? ` · ${category.description}`
                          : ""}
                      </p>
                    </div>
                    <ReorderControls
                      className="flex shrink-0 gap-1 sm:hidden"
                      isFirst={index === 0}
                      isLast={index === categories.length - 1}
                      onMove={(dir) => reorderCategory(category.id, dir)}
                    />
                  </div>
                  <AdminButton
                    variant="secondary"
                    type="button"
                    onClick={() => openEdit(category)}
                  >
                    Edit
                  </AdminButton>
                </div>
              </AdminDividedListItem>
            ))}
          </AdminDividedList>
        )}
      </AdminSection>
      {addOpen ? categoryForm(createCategory, "Add category", false) : null}
      {editId ? categoryForm(saveCategory, "Edit category", true) : null}
    </>
  );
}