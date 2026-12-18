import {
  createCategory,
  createMenuItem,
  createModifierGroup,
  createModifierOption,
  deleteCategory,
  deleteMenuItem,
  deleteModifierGroup,
  deleteModifierOption,
  updateCategory,
  updateMenuItem,
  updateMenuPdf,
  updateModifierGroup,
  updateModifierOption,
} from "@/app/admin/actions";
import Image from "@/components/AppImage";
import { MenuAdminTabs } from "@/components/admin/MenuAdminTabs";
import {
  AdminPageHeader,
  AdminPanel,
  EmptyState,
  Field,
  inputClass,
  textareaClass,
} from "@/components/admin/AdminUi";
import { SubmitButton } from "@/components/admin/SubmitButton";
import {
  getCategories,
  getMenuItemModifierMap,
  getMenuItems,
  getModifierGroups,
} from "@/lib/admin/data";
import { centsToEuroInput } from "@/lib/admin/euro";
import { getMenuPdfUrl } from "@/lib/storage/public-urls";

export const metadata = { title: "Menu" };
export const dynamic = "force-dynamic";

export default async function AdminMenuPage() {
  const [
    categories,
    { items },
    modifierGroups,
    itemModifierMap,
  ] = await Promise.all([
    getCategories(),
    getMenuItems(),
    getModifierGroups(),
    getMenuItemModifierMap(),
  ]);

  const pdfsPanel = (
    <section id="menu-pdfs" className="space-y-6">
        <h2 className="text-lg font-semibold text-zinc-900">Menu PDFs</h2>
        <p className="text-sm text-zinc-600">
          These downloads stay on the homepage until you replace or remove the
          files.
        </p>
        <div className="grid gap-6 lg:grid-cols-2">
          <MenuPdfPanel
            kind="dineIn"
            title="Dine-in menu"
            description="PDF opened from the dine-in menu card on the homepage."
            href={getMenuPdfUrl("dineIn")}
          />
          <MenuPdfPanel
            kind="delivery"
            title="Takeaway & delivery menu"
            description="PDF opened from the takeaway and delivery menu card."
            href={getMenuPdfUrl("delivery")}
          />
        </div>
    </section>
  );

  const categoriesPanel = (
      <section id="categories">
        <AdminPanel
          title="Categories"
          description="Organize dishes into groups such as pizza, pasta, salads, and drinks."
        >
          <form
            action={createCategory}
            className="mb-6 grid gap-4 md:grid-cols-[1fr_1fr_120px_auto] md:items-end"
          >
            <Field label="Name">
              <input
                className={inputClass}
                name="name"
                required
                placeholder="Pizza"
              />
            </Field>
            <Field label="Description">
              <input
                className={inputClass}
                name="description"
                placeholder="Stone-baked classics"
              />
            </Field>
            <Field label="Order">
              <input
                className={inputClass}
                name="sort_order"
                type="number"
                defaultValue={categories.length + 1}
              />
            </Field>
            <SubmitButton>Add</SubmitButton>
          </form>

          {categories.length === 0 ? (
            <EmptyState
              title="No categories yet"
              description="Create categories first, then add menu items."
            />
          ) : (
            <div className="grid gap-4">
              {categories.map((category) => (
                <form
                  key={category.id}
                  action={updateCategory}
                  className="rounded-2xl border border-stone-200 bg-stone-50 p-4"
                >
                  <input type="hidden" name="id" value={category.id} />
                  <div className="grid gap-4 md:grid-cols-[1fr_1fr_110px_auto] md:items-start">
                    <Field label="Name">
                      <input
                        className={inputClass}
                        name="name"
                        required
                        defaultValue={category.name}
                      />
                    </Field>
                    <Field label="Description">
                      <textarea
                        className={`${textareaClass} min-h-10`}
                        name="description"
                        defaultValue={category.description ?? ""}
                        rows={1}
                      />
                    </Field>
                    <Field label="Order">
                      <input
                        className={inputClass}
                        name="sort_order"
                        type="number"
                        defaultValue={category.sort_order}
                      />
                    </Field>
                    <div className="flex gap-2 md:pt-6">
                      <SubmitButton variant="secondary">Save</SubmitButton>
                      <button
                        formAction={deleteCategory}
                        type="submit"
                        className="rounded-xl bg-red-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-800"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </form>
              ))}
            </div>
          )}
        </AdminPanel>
      </section>
  );

  const itemsPanel = (
      <section id="dishes">
        <AdminPanel
          title="Menu items"
          description="Prices in EUR, VAT at 7% or 19%, allergens, and linked extras."
        >
          {categories.length === 0 ? (
            <EmptyState
              title="Categories required"
              description="Add at least one category before creating menu items."
            />
          ) : (
            <>
              <form
                action={createMenuItem}
                className="mb-8 space-y-4 rounded-2xl border border-dashed border-stone-300 bg-white p-4"
              >
                <p className="text-sm font-semibold text-zinc-900">New item</p>
                <MenuItemFields
                  categories={categories}
                  modifierGroups={modifierGroups}
                  assignedGroupIds={[]}
                />
                <SubmitButton>Add item</SubmitButton>
              </form>

              {items.length === 0 ? (
                <EmptyState
                  title="No menu items yet"
                  description="Add your first dish to the menu."
                />
              ) : (
                <div className="grid gap-4">
                  {items.map((item) => (
                    <form
                      key={item.id}
                      action={updateMenuItem}
                      className="rounded-2xl border border-stone-200 bg-stone-50 p-4"
                    >
                      <input type="hidden" name="id" value={item.id} />
                      <input
                        type="hidden"
                        name="current_image_path"
                        value={item.image_path ?? ""}
                      />
                      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                        <p className="font-semibold text-zinc-900">
                          {item.item_number ? `${item.item_number} ` : ""}
                          {item.name}
                        </p>
                        <span className="text-xs text-zinc-500">
                          {item.categoryName}
                        </span>
                      </div>
                      {item.imageUrl ? (
                        <div className="relative mb-4 aspect-video max-w-xs overflow-hidden rounded-xl bg-zinc-200">
                          <Image
                            src={item.imageUrl}
                            alt=""
                            fill
                            className="object-cover"
                            sizes="320px"
                          />
                        </div>
                      ) : null}
                      <MenuItemFields
                        categories={categories}
                        item={item}
                        modifierGroups={modifierGroups}
                        assignedGroupIds={
                          itemModifierMap.get(item.id) ?? []
                        }
                      />
                      <div className="mt-4 flex flex-wrap gap-2">
                        <SubmitButton variant="secondary">Save</SubmitButton>
                        <button
                          formAction={deleteMenuItem}
                          type="submit"
                          className="rounded-xl bg-red-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-800"
                        >
                          Delete
                        </button>
                        <input
                          type="hidden"
                          name="image_path"
                          value={item.image_path ?? ""}
                        />
                      </div>
                    </form>
                  ))}
                </div>
              )}
            </>
          )}
        </AdminPanel>
      </section>
  );

  const modifiersPanel = (
      <section id="extras">
        <AdminPanel
          title="Extras & options"
          description='For example "Extra toppings", pasta swaps, or sides with a surcharge.'
        >
          <form
            action={createModifierGroup}
            className="mb-6 grid gap-4 md:grid-cols-2 lg:grid-cols-[1fr_1fr_80px_80px_80px_auto]"
          >
            <Field label="Group name">
              <input
                className={inputClass}
                name="name"
                required
                placeholder="Extra toppings"
              />
            </Field>
            <Field label="Description">
              <input className={inputClass} name="description" />
            </Field>
            <Field label="Min select">
              <input
                className={inputClass}
                name="min_select"
                type="number"
                min={0}
                defaultValue={0}
              />
            </Field>
            <Field label="Max select">
              <input
                className={inputClass}
                name="max_select"
                type="number"
                min={0}
                defaultValue={1}
              />
            </Field>
            <Field label="Order">
              <input
                className={inputClass}
                name="sort_order"
                type="number"
                defaultValue={modifierGroups.length + 1}
              />
            </Field>
            <div className="flex flex-col justify-end gap-2 md:pt-6">
              <label className="flex items-center gap-2 text-sm">
                <input name="is_required" type="checkbox" />
                Required selection
              </label>
              <SubmitButton>Add group</SubmitButton>
            </div>
          </form>

          {modifierGroups.length === 0 ? (
            <EmptyState
              title="No modifier groups yet"
              description="Create groups, then assign them to individual menu items."
            />
          ) : (
            <div className="grid gap-6">
              {modifierGroups.map((group) => (
                <div key={group.id}>
                  <form
                    action={updateModifierGroup}
                    className="rounded-2xl border border-stone-200 bg-stone-50 p-4"
                  >
                    <input type="hidden" name="id" value={group.id} />
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-[1fr_1fr_72px_72px_72px_auto]">
                      <Field label="Name">
                        <input
                          className={inputClass}
                          name="name"
                          required
                          defaultValue={group.name}
                        />
                      </Field>
                      <Field label="Description">
                        <input
                          className={inputClass}
                          name="description"
                          defaultValue={group.description ?? ""}
                        />
                      </Field>
                      <Field label="Min">
                        <input
                          className={inputClass}
                          name="min_select"
                          type="number"
                          defaultValue={group.min_select}
                        />
                      </Field>
                      <Field label="Max">
                        <input
                          className={inputClass}
                          name="max_select"
                          type="number"
                          defaultValue={group.max_select}
                        />
                      </Field>
                      <Field label="Order">
                        <input
                          className={inputClass}
                          name="sort_order"
                          type="number"
                          defaultValue={group.sort_order}
                        />
                      </Field>
                      <div className="flex flex-wrap items-end gap-2 md:pt-6">
                        <label className="flex items-center gap-2 text-sm">
                          <input
                            name="is_required"
                            type="checkbox"
                            defaultChecked={group.is_required}
                          />
                          Required
                        </label>
                        <SubmitButton variant="secondary">Save</SubmitButton>
                        <button
                          formAction={deleteModifierGroup}
                          type="submit"
                          className="rounded-xl bg-red-700 px-3 py-2 text-sm font-medium text-white"
                        >
                          Delete group
                        </button>
                      </div>
                    </div>
                  </form>

                  <div className="mt-4 space-y-3 pl-0 sm:pl-4">
                    {group.options.map((option) => (
                      <form
                        key={option.id}
                        action={updateModifierOption}
                        className="flex flex-col gap-3 rounded-xl border border-stone-200 bg-white p-3 sm:flex-row sm:flex-wrap sm:items-end"
                      >
                        <input type="hidden" name="id" value={option.id} />
                        <Field label="Option">
                          <input
                            className={inputClass}
                            name="name"
                            required
                            defaultValue={option.name}
                          />
                        </Field>
                        <Field label="Extra price (EUR)">
                          <input
                            className={inputClass}
                            name="price"
                            defaultValue={centsToEuroInput(option.price_cents)}
                          />
                        </Field>
                        <Field label="Order">
                          <input
                            className={inputClass}
                            name="sort_order"
                            type="number"
                            defaultValue={option.sort_order}
                          />
                        </Field>
                        <label className="flex items-center gap-2 text-sm">
                          <input
                            name="is_available"
                            type="checkbox"
                            defaultChecked={option.is_available}
                          />
                          Available
                        </label>
                        <div className="flex gap-2">
                          <SubmitButton variant="secondary">Save option</SubmitButton>
                          <button
                            formAction={deleteModifierOption}
                            type="submit"
                            className="rounded-xl bg-red-700 px-3 py-2 text-sm text-white"
                          >
                            Delete
                          </button>
                        </div>
                      </form>
                    ))}

                    <form
                      action={createModifierOption}
                      className="flex flex-col gap-3 rounded-xl border border-dashed border-stone-300 p-3 sm:flex-row sm:flex-wrap sm:items-end"
                    >
                      <input type="hidden" name="group_id" value={group.id} />
                      <Field label="New option">
                        <input className={inputClass} name="name" required />
                      </Field>
                      <Field label="Extra price (EUR)">
                        <input
                          className={inputClass}
                          name="price"
                          defaultValue="0.00"
                        />
                      </Field>
                      <Field label="Order">
                        <input
                          className={inputClass}
                          name="sort_order"
                          type="number"
                          defaultValue={group.options.length + 1}
                        />
                      </Field>
                      <label className="flex items-center gap-2 text-sm">
                        <input name="is_available" type="checkbox" defaultChecked />
                        Available
                      </label>
                      <SubmitButton>Add option</SubmitButton>
                    </form>
                  </div>
                </div>
              ))}
            </div>
          )}
        </AdminPanel>
      </section>
  );

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Menu"
        description="Categories, dishes, modifiers, and PDF menus for the public site and /bestellen."
      />
      <MenuAdminTabs
        itemsPanel={itemsPanel}
        categoriesPanel={categoriesPanel}
        modifiersPanel={modifiersPanel}
        pdfsPanel={pdfsPanel}
      />
    </div>
  );
}

function MenuPdfPanel({
  kind,
  title,
  description,
  href,
}: {
  kind: "dineIn" | "delivery";
  title: string;
  description: string;
  href: string;
}) {
  return (
    <AdminPanel title={title} description={description}>
      <form action={updateMenuPdf} className="space-y-4">
        <input type="hidden" name="menu_kind" value={kind} />
        <Field label="PDF file" hint="Uploading again replaces the current file.">
          <input
            className={inputClass}
            name="pdf"
            type="file"
            accept="application/pdf,.pdf"
            required
          />
        </Field>
        <div className="flex flex-wrap items-center gap-3">
          <SubmitButton>Upload PDF</SubmitButton>
          <a
            href={href}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-10 items-center rounded-xl border border-stone-200 bg-white px-4 text-sm font-medium text-stone-800 shadow-sm transition hover:border-stone-300 hover:bg-stone-50"
          >
            Open current PDF
          </a>
        </div>
      </form>
    </AdminPanel>
  );
}

type CategoryOption = { id: string; name: string };

type MenuItemForm = {
  id: string;
  category_id: string;
  name: string;
  description: string | null;
  price_cents: number;
  item_number: string | null;
  allergens: string | null;
  additives: string | null;
  vat_rate: number;
  is_available: boolean;
  is_featured: boolean;
  is_pickup_available: boolean;
  is_delivery_available: boolean;
  sort_order: number;
};

function MenuItemFields({
  categories,
  item,
  modifierGroups,
  assignedGroupIds,
}: {
  categories: CategoryOption[];
  item?: MenuItemForm;
  modifierGroups: { id: string; name: string }[];
  assignedGroupIds: string[];
}) {
  const price = item ? centsToEuroInput(item.price_cents) : "";
  const assigned = new Set(assignedGroupIds);

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Field label="Category">
        <select
          className={inputClass}
          name="category_id"
          required
          defaultValue={item?.category_id ?? categories[0]?.id}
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
          name="item_number"
          placeholder="201"
          defaultValue={item?.item_number ?? ""}
        />
      </Field>
      <Field label="Name">
        <input
          className={inputClass}
          name="name"
          required
          defaultValue={item?.name ?? ""}
        />
      </Field>
      <Field label="Price (EUR)">
        <input
          className={inputClass}
          name="price"
          inputMode="decimal"
          required
          defaultValue={price}
        />
      </Field>
      <div className="md:col-span-2">
        <Field label="Description">
          <textarea
            className={`${textareaClass} min-h-20`}
            name="description"
            defaultValue={item?.description ?? ""}
          />
        </Field>
      </div>
      <Field label="Allergens" hint='For example "a, g".'>
        <input
          className={inputClass}
          name="allergens"
          defaultValue={item?.allergens ?? ""}
        />
      </Field>
      <Field label="Additives" hint='For example "1, 2".'>
        <input
          className={inputClass}
          name="additives"
          defaultValue={item?.additives ?? ""}
        />
      </Field>
      <Field label="VAT">
        <select
          className={inputClass}
          name="vat_rate"
          defaultValue={item?.vat_rate ?? 7}
        >
          <option value={7}>7%</option>
          <option value={19}>19%</option>
        </select>
      </Field>
      <Field label="Order">
        <input
          className={inputClass}
          name="sort_order"
          type="number"
          defaultValue={item?.sort_order ?? 0}
        />
      </Field>
      <Field label="Image (optional)">
        <input className={inputClass} name="image" type="file" accept="image/*" />
      </Field>
      <div className="flex flex-col gap-2 text-sm text-zinc-700 md:pt-6">
        <label className="flex items-center gap-2">
          <input
            name="is_available"
            type="checkbox"
            defaultChecked={item?.is_available ?? true}
          />
          Visible on menu
        </label>
        <label className="flex items-center gap-2">
          <input
            name="is_featured"
            type="checkbox"
            defaultChecked={item?.is_featured ?? false}
          />
          Featured on homepage
        </label>
        <label className="flex items-center gap-2">
          <input
            name="is_pickup_available"
            type="checkbox"
            defaultChecked={item?.is_pickup_available ?? true}
          />
          Available for pickup
        </label>
        <label className="flex items-center gap-2">
          <input
            name="is_delivery_available"
            type="checkbox"
            defaultChecked={item?.is_delivery_available ?? true}
          />
          Available for delivery
        </label>
      </div>
      {modifierGroups.length > 0 ? (
        <div className="md:col-span-2">
          <p className="mb-2 text-sm font-medium text-zinc-800">Modifier groups</p>
          <div className="flex flex-wrap gap-3">
            {modifierGroups.map((group) => (
              <label
                key={group.id}
                className="flex items-center gap-2 rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm"
              >
                <input
                  type="checkbox"
                  name="modifier_group_ids"
                  value={group.id}
                  defaultChecked={assigned.has(group.id)}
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