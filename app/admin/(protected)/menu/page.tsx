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
  AdminExpandableRow,
  AdminInsetDividers,
  AdminPageHeader,
  AdminPanel,
  EmptyState,
  Field,
  adminFormActions,
  adminFormGrid,
  inputClass,
  textareaClass,
} from "@/components/admin/AdminUi";
import { adminButtonClass } from "@/components/admin/ui/AdminButton";
import { formatPriceCents } from "@/lib/format";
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
    <AdminPanel
      title="Menu PDFs"
      description="These downloads stay on the homepage until you replace the files."
    >
      <AdminInsetDividers>
        <MenuPdfRow
          kind="dineIn"
          title="Dine-in menu"
          description="Opened from the dine-in card on the homepage."
          href={getMenuPdfUrl("dineIn")}
        />
        <MenuPdfRow
          kind="delivery"
          title="Takeaway & delivery menu"
          description="Opened from the takeaway and delivery card."
          href={getMenuPdfUrl("delivery")}
        />
      </AdminInsetDividers>
    </AdminPanel>
  );

  const categoriesPanel = (
    <AdminPanel
      title="Categories"
      description="Organize dishes into groups such as pizza, pasta, salads, and drinks."
    >
      <AdminInsetDividers>
        <AdminExpandableRow
          defaultOpen
          summary={
            <p className="font-semibold text-[#1c1917]">Add category</p>
          }
        >
          <form
            action={createCategory}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_7rem_auto] lg:items-end"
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
        </AdminExpandableRow>
        {categories.map((category) => (
          <AdminExpandableRow
            key={category.id}
            summary={
              <div>
                <p className="font-semibold text-[#1c1917]">{category.name}</p>
                <p className="text-sm text-[#57534e]">
                  Order{" "}
                  <span className="tabular-nums">{category.sort_order}</span>
                </p>
              </div>
            }
          >
            <form action={updateCategory} className="space-y-4">
              <input type="hidden" name="id" value={category.id} />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_7rem]">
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
                    rows={2}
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
              </div>
              <div className={adminFormActions}>
                <SubmitButton variant="secondary">Save</SubmitButton>
                <SubmitButton variant="danger" formAction={deleteCategory}>
                  Delete
                </SubmitButton>
              </div>
            </form>
          </AdminExpandableRow>
        ))}
      </AdminInsetDividers>
      {categories.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            title="No categories yet"
            description="Create categories first, then add menu items."
          />
        </div>
      ) : null}
    </AdminPanel>
  );

  const itemsPanel =
    categories.length === 0 ? (
      <AdminPanel
        title="Menu items"
        description="Add at least one category before creating dishes."
      >
        <EmptyState
          title="Categories required"
          description="Open the Categories tab and create your first group."
        />
      </AdminPanel>
    ) : (
      <AdminPanel
        title="Menu items"
        description="Prices in EUR, VAT at 7% or 19%, allergens, and linked extras."
      >
        <AdminInsetDividers>
          <AdminExpandableRow
            defaultOpen
            summary={<p className="font-semibold text-[#1c1917]">New dish</p>}
          >
            <form action={createMenuItem} className="space-y-4">
              <MenuItemFields
                categories={categories}
                modifierGroups={modifierGroups}
                assignedGroupIds={[]}
              />
              <SubmitButton>Add item</SubmitButton>
            </form>
          </AdminExpandableRow>
          {items.map((item) => (
            <AdminExpandableRow
              key={item.id}
              summary={
                <div>
                  <p className="font-semibold text-[#1c1917]">
                    {item.item_number ? `${item.item_number} ` : ""}
                    {item.name}
                  </p>
                  <p className="text-sm text-[#57534e]">
                    {item.categoryName} ·{" "}
                    <span className="tabular-nums font-medium text-[#1c1917]">
                      {formatPriceCents(item.price_cents)}
                    </span>
                    {!item.is_available ? " · Hidden" : ""}
                  </p>
                </div>
              }
            >
              <form action={updateMenuItem} className="space-y-4">
                <input type="hidden" name="id" value={item.id} />
                <input
                  type="hidden"
                  name="current_image_path"
                  value={item.image_path ?? ""}
                />
                <input type="hidden" name="image_path" value={item.image_path ?? ""} />
                {item.imageUrl ? (
                  <div className="relative aspect-video max-w-sm overflow-hidden rounded-xl bg-stone-200">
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
                  assignedGroupIds={itemModifierMap.get(item.id) ?? []}
                />
                <div className={adminFormActions}>
                  <SubmitButton variant="secondary">Save</SubmitButton>
                  <SubmitButton variant="danger" formAction={deleteMenuItem}>
                    Delete
                  </SubmitButton>
                </div>
              </form>
            </AdminExpandableRow>
          ))}
        </AdminInsetDividers>
        {items.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title="No menu items yet"
              description="Use New dish above to add your first item."
            />
          </div>
        ) : null}
      </AdminPanel>
    );

  const modifiersPanel = (
    <AdminPanel
      title="Extras & options"
      description='For example "Extra toppings", pasta swaps, or sides with a surcharge.'
    >
      <AdminInsetDividers>
        <AdminExpandableRow
          defaultOpen
          summary={<p className="font-semibold text-[#1c1917]">New modifier group</p>}
        >
          <form
            action={createModifierGroup}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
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
            <div className="flex flex-col justify-end gap-3 sm:col-span-2 lg:col-span-3">
              <label className="flex min-h-[44px] items-center gap-2 text-sm text-[#57534e]">
                <input name="is_required" type="checkbox" />
                Required selection
              </label>
              <SubmitButton>Add group</SubmitButton>
            </div>
          </form>
        </AdminExpandableRow>

        {modifierGroups.map((group) => (
          <AdminExpandableRow
            key={group.id}
            summary={
              <div>
                <p className="font-semibold text-[#1c1917]">{group.name}</p>
                <p className="text-sm text-[#57534e]">
                  {group.options.length} option
                  {group.options.length === 1 ? "" : "s"}
                  {group.is_required ? " · Required" : ""}
                </p>
              </div>
            }
          >
            <form action={updateModifierGroup} className="space-y-4">
              <input type="hidden" name="id" value={group.id} />
              <div className={adminFormGrid}>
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
                <label className="flex min-h-[44px] items-center gap-2 text-sm text-[#57534e]">
                  <input
                    name="is_required"
                    type="checkbox"
                    defaultChecked={group.is_required}
                  />
                  Required
                </label>
              </div>
              <div className={adminFormActions}>
                <SubmitButton variant="secondary">Save group</SubmitButton>
                <SubmitButton variant="danger" formAction={deleteModifierGroup}>
                  Delete group
                </SubmitButton>
              </div>
            </form>

            <div className="mt-6 border-t border-[#e7e5e4] pt-4">
              <p className="text-sm font-semibold text-[#1c1917]">Options</p>
              <div className="mt-3 divide-y divide-[#e7e5e4]">
                {group.options.map((option) => (
                  <AdminExpandableRow
                    key={option.id}
                    className="px-0 sm:px-0"
                    summary={
                      <p className="text-sm font-medium text-[#1c1917]">
                        {option.name}{" "}
                        <span className="tabular-nums text-[#57534e]">
                          +{centsToEuroInput(option.price_cents)} €
                        </span>
                      </p>
                    }
                  >
                    <form action={updateModifierOption} className="space-y-4">
                      <input type="hidden" name="id" value={option.id} />
                      <div className={adminFormGrid}>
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
                        <label className="flex min-h-[44px] items-center gap-2 text-sm text-[#57534e]">
                          <input
                            name="is_available"
                            type="checkbox"
                            defaultChecked={option.is_available}
                          />
                          Available
                        </label>
                      </div>
                      <div className={adminFormActions}>
                        <SubmitButton variant="secondary">Save option</SubmitButton>
                        <SubmitButton variant="danger" formAction={deleteModifierOption}>
                          Delete
                        </SubmitButton>
                      </div>
                    </form>
                  </AdminExpandableRow>
                ))}
              </div>
              <div className="border-t border-[#e7e5e4] pt-4">
                <p className="mb-3 text-sm font-medium text-[#57534e]">New option</p>
                <form action={createModifierOption} className="space-y-4">
                  <input type="hidden" name="group_id" value={group.id} />
                  <div className={adminFormGrid}>
                    <Field label="Name">
                      <input className={inputClass} name="name" required />
                    </Field>
                    <Field label="Extra price (EUR)">
                      <input className={inputClass} name="price" defaultValue="0.00" />
                    </Field>
                    <Field label="Order">
                      <input
                        className={inputClass}
                        name="sort_order"
                        type="number"
                        defaultValue={group.options.length + 1}
                      />
                    </Field>
                    <label className="flex min-h-[44px] items-center gap-2 text-sm text-[#57534e]">
                      <input name="is_available" type="checkbox" defaultChecked />
                      Available
                    </label>
                  </div>
                  <SubmitButton>Add option</SubmitButton>
                </form>
              </div>
            </div>
          </AdminExpandableRow>
        ))}
      </AdminInsetDividers>
      {modifierGroups.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            title="No modifier groups yet"
            description="Create groups, then assign them to menu items."
          />
        </div>
      ) : null}
    </AdminPanel>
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

function MenuPdfRow({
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
    <AdminExpandableRow
      summary={
        <div>
          <p className="font-semibold text-[#1c1917]">{title}</p>
          <p className="text-sm text-[#57534e]">{description}</p>
        </div>
      }
    >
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
        <div className={adminFormActions}>
          <SubmitButton>Upload PDF</SubmitButton>
          <a
            href={href}
            target="_blank"
            rel="noreferrer"
            className={adminButtonClass("secondary")}
          >
            Open current PDF
          </a>
        </div>
      </form>
    </AdminExpandableRow>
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
    <div className={adminFormGrid}>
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
      <div className="flex flex-col gap-2 text-sm text-[#57534e] sm:col-span-2">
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
          <p className="mb-2 text-sm font-medium text-[#1c1917]">Modifier groups</p>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {modifierGroups.map((group) => (
              <label
                key={group.id}
                className="flex min-h-[44px] items-center gap-2 text-sm text-[#57534e]"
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