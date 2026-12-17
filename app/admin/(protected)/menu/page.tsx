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

export const metadata = { title: "Speisekarte" };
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

  return (
    <div className="space-y-12">
      <AdminPageHeader
        eyebrow="Bestellungen"
        title="Speisekarte verwalten"
        description="Kategorien, Gerichte, Extras und PDF-Speisekarten für die Website. Die Online-Bestellung folgt in einem späteren Schritt."
      />

      <section id="pdf-menues" className="scroll-mt-24 space-y-6">
        <h2 className="text-lg font-semibold text-zinc-900">PDF-Speisekarten</h2>
        <p className="text-sm text-zinc-600">
          Diese Downloads bleiben auf der Startseite verfügbar, solange du sie
          nicht entfernst.
        </p>
        <div className="grid gap-6 lg:grid-cols-2">
          <MenuPdfPanel
            kind="dineIn"
            title="Speisekarte im Restaurant"
            description="PDF für die Karte „Speisekarte Restaurant“ auf der Startseite."
            href={getMenuPdfUrl("dineIn")}
          />
          <MenuPdfPanel
            kind="delivery"
            title="Liefer- und Abholkarte"
            description="PDF für Lieferung und Abholung auf der Startseite."
            href={getMenuPdfUrl("delivery")}
          />
        </div>
      </section>

      <section id="kategorien" className="scroll-mt-24">
        <AdminPanel
          title="Kategorien"
          description="Zum Beispiel Pizza, Pasta, Salate, Getränke."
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
            <Field label="Beschreibung">
              <input
                className={inputClass}
                name="description"
                placeholder="Aus dem Steinofen"
              />
            </Field>
            <Field label="Reihenfolge">
              <input
                className={inputClass}
                name="sort_order"
                type="number"
                defaultValue={categories.length + 1}
              />
            </Field>
            <SubmitButton>Hinzufügen</SubmitButton>
          </form>

          {categories.length === 0 ? (
            <EmptyState
              title="Noch keine Kategorien"
              description="Lege zuerst Kategorien an, dann Gerichte."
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
                    <Field label="Beschreibung">
                      <textarea
                        className={`${textareaClass} min-h-10`}
                        name="description"
                        defaultValue={category.description ?? ""}
                        rows={1}
                      />
                    </Field>
                    <Field label="Reihenfolge">
                      <input
                        className={inputClass}
                        name="sort_order"
                        type="number"
                        defaultValue={category.sort_order}
                      />
                    </Field>
                    <div className="flex gap-2 md:pt-6">
                      <SubmitButton variant="secondary">Speichern</SubmitButton>
                      <button
                        formAction={deleteCategory}
                        type="submit"
                        className="rounded-xl bg-red-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-800"
                      >
                        Löschen
                      </button>
                    </div>
                  </div>
                </form>
              ))}
            </div>
          )}
        </AdminPanel>
      </section>

      <section id="gerichte" className="scroll-mt-24">
        <AdminPanel
          title="Gerichte"
          description="Preise in Euro, MwSt. 7 % oder 19 %, Allergene und Extras."
        >
          {categories.length === 0 ? (
            <EmptyState
              title="Kategorien fehlen"
              description="Bitte zuerst mindestens eine Kategorie anlegen."
            />
          ) : (
            <>
              <form
                action={createMenuItem}
                className="mb-8 space-y-4 rounded-2xl border border-dashed border-stone-300 bg-white p-4"
              >
                <p className="text-sm font-semibold text-zinc-900">Neues Gericht</p>
                <MenuItemFields
                  categories={categories}
                  modifierGroups={modifierGroups}
                  assignedGroupIds={[]}
                />
                <SubmitButton>Gericht anlegen</SubmitButton>
              </form>

              {items.length === 0 ? (
                <EmptyState
                  title="Noch keine Gerichte"
                  description="Füge dein erstes Gericht hinzu."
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
                          {item.item_number ? `${item.item_number} · ` : ""}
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
                        <SubmitButton variant="secondary">Speichern</SubmitButton>
                        <button
                          formAction={deleteMenuItem}
                          type="submit"
                          className="rounded-xl bg-red-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-800"
                        >
                          Löschen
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

      <section id="extras" className="scroll-mt-24">
        <AdminPanel
          title="Extras & Optionen"
          description='Zum Beispiel „Extra Zutaten“, Pastawahl oder Beilagen mit Aufpreis.'
        >
          <form
            action={createModifierGroup}
            className="mb-6 grid gap-4 md:grid-cols-2 lg:grid-cols-[1fr_1fr_80px_80px_80px_auto]"
          >
            <Field label="Gruppenname">
              <input
                className={inputClass}
                name="name"
                required
                placeholder="Extra Zutaten"
              />
            </Field>
            <Field label="Beschreibung">
              <input className={inputClass} name="description" />
            </Field>
            <Field label="Mindestwahl">
              <input
                className={inputClass}
                name="min_select"
                type="number"
                min={0}
                defaultValue={0}
              />
            </Field>
            <Field label="Maximalwahl">
              <input
                className={inputClass}
                name="max_select"
                type="number"
                min={0}
                defaultValue={1}
              />
            </Field>
            <Field label="Reihenfolge">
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
                Pflichtauswahl
              </label>
              <SubmitButton>Gruppe anlegen</SubmitButton>
            </div>
          </form>

          {modifierGroups.length === 0 ? (
            <EmptyState
              title="Noch keine Extra-Gruppen"
              description="Lege Gruppen an und ordne sie danach einzelnen Gerichten zu."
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
                      <Field label="Beschreibung">
                        <input
                          className={inputClass}
                          name="description"
                          defaultValue={group.description ?? ""}
                        />
                      </Field>
                      <Field label="Min.">
                        <input
                          className={inputClass}
                          name="min_select"
                          type="number"
                          defaultValue={group.min_select}
                        />
                      </Field>
                      <Field label="Max.">
                        <input
                          className={inputClass}
                          name="max_select"
                          type="number"
                          defaultValue={group.max_select}
                        />
                      </Field>
                      <Field label="Reihenf.">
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
                          Pflicht
                        </label>
                        <SubmitButton variant="secondary">Speichern</SubmitButton>
                        <button
                          formAction={deleteModifierGroup}
                          type="submit"
                          className="rounded-xl bg-red-700 px-3 py-2 text-sm font-medium text-white"
                        >
                          Gruppe löschen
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
                        <Field label="Aufpreis (EUR)">
                          <input
                            className={inputClass}
                            name="price"
                            defaultValue={centsToEuroInput(option.price_cents)}
                          />
                        </Field>
                        <Field label="Reihenf.">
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
                          Verfügbar
                        </label>
                        <div className="flex gap-2">
                          <SubmitButton variant="secondary">Option speichern</SubmitButton>
                          <button
                            formAction={deleteModifierOption}
                            type="submit"
                            className="rounded-xl bg-red-700 px-3 py-2 text-sm text-white"
                          >
                            Löschen
                          </button>
                        </div>
                      </form>
                    ))}

                    <form
                      action={createModifierOption}
                      className="flex flex-col gap-3 rounded-xl border border-dashed border-stone-300 p-3 sm:flex-row sm:flex-wrap sm:items-end"
                    >
                      <input type="hidden" name="group_id" value={group.id} />
                      <Field label="Neue Option">
                        <input className={inputClass} name="name" required />
                      </Field>
                      <Field label="Aufpreis (EUR)">
                        <input
                          className={inputClass}
                          name="price"
                          defaultValue="0,00"
                        />
                      </Field>
                      <Field label="Reihenf.">
                        <input
                          className={inputClass}
                          name="sort_order"
                          type="number"
                          defaultValue={group.options.length + 1}
                        />
                      </Field>
                      <label className="flex items-center gap-2 text-sm">
                        <input name="is_available" type="checkbox" defaultChecked />
                        Verfügbar
                      </label>
                      <SubmitButton>Option hinzufügen</SubmitButton>
                    </form>
                  </div>
                </div>
              ))}
            </div>
          )}
        </AdminPanel>
      </section>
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
        <Field label="PDF-Datei" hint="Erneutes Hochladen ersetzt die aktuelle Datei.">
          <input
            className={inputClass}
            name="pdf"
            type="file"
            accept="application/pdf,.pdf"
            required
          />
        </Field>
        <div className="flex flex-wrap items-center gap-3">
          <SubmitButton>PDF hochladen</SubmitButton>
          <a
            href={href}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-10 items-center rounded-xl border border-stone-200 bg-white px-4 text-sm font-medium text-stone-800 shadow-sm transition hover:border-stone-300 hover:bg-stone-50"
          >
            Aktuelles PDF öffnen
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
      <Field label="Kategorie">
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
      <Field label="Artikelnummer">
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
      <Field label="Preis (EUR)">
        <input
          className={inputClass}
          name="price"
          inputMode="decimal"
          required
          defaultValue={price}
        />
      </Field>
      <div className="md:col-span-2">
        <Field label="Beschreibung">
          <textarea
            className={`${textareaClass} min-h-20`}
            name="description"
            defaultValue={item?.description ?? ""}
          />
        </Field>
      </div>
      <Field label="Allergene" hint='Zum Beispiel „a, g“.'>
        <input
          className={inputClass}
          name="allergens"
          defaultValue={item?.allergens ?? ""}
        />
      </Field>
      <Field label="Zusatzstoffe" hint='Zum Beispiel „1, 2“.'>
        <input
          className={inputClass}
          name="additives"
          defaultValue={item?.additives ?? ""}
        />
      </Field>
      <Field label="MwSt.">
        <select
          className={inputClass}
          name="vat_rate"
          defaultValue={item?.vat_rate ?? 7}
        >
          <option value={7}>7 %</option>
          <option value={19}>19 %</option>
        </select>
      </Field>
      <Field label="Reihenfolge">
        <input
          className={inputClass}
          name="sort_order"
          type="number"
          defaultValue={item?.sort_order ?? 0}
        />
      </Field>
      <Field label="Bild (optional)">
        <input className={inputClass} name="image" type="file" accept="image/*" />
      </Field>
      <div className="flex flex-col gap-2 text-sm text-zinc-700 md:pt-6">
        <label className="flex items-center gap-2">
          <input
            name="is_available"
            type="checkbox"
            defaultChecked={item?.is_available ?? true}
          />
          Auf der Karte sichtbar
        </label>
        <label className="flex items-center gap-2">
          <input
            name="is_featured"
            type="checkbox"
            defaultChecked={item?.is_featured ?? false}
          />
          Als Highlight markieren
        </label>
        <label className="flex items-center gap-2">
          <input
            name="is_pickup_available"
            type="checkbox"
            defaultChecked={item?.is_pickup_available ?? true}
          />
          Abholung möglich
        </label>
        <label className="flex items-center gap-2">
          <input
            name="is_delivery_available"
            type="checkbox"
            defaultChecked={item?.is_delivery_available ?? true}
          />
          Lieferung möglich
        </label>
      </div>
      {modifierGroups.length > 0 ? (
        <div className="md:col-span-2">
          <p className="mb-2 text-sm font-medium text-zinc-800">Extra-Gruppen</p>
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