import {
  createDeliveryZone,
  deleteDeliveryZone,
  updateDeliveryZone,
  updateOrderingSettings,
} from "@/app/admin/actions";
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
  getDeliveryZones,
  getOrderingSettings,
} from "@/lib/admin/data";
import { centsToEuroInput } from "@/lib/admin/euro";

export const metadata = { title: "Lieferung & Bestellungen" };
export const dynamic = "force-dynamic";

export default async function AdminDeliveryPage() {
  const [zones, settings] = await Promise.all([
    getDeliveryZones(),
    getOrderingSettings(),
  ]);

  return (
    <div className="space-y-10">
      <AdminPageHeader
        eyebrow="Bestellungen"
        title="Lieferung & Einstellungen"
        description="Liefergebiete und Schalter für die spätere Online-Bestellung. Die Bestellung bleibt standardmäßig deaktiviert, bis du sie aktivierst."
      />

      <AdminPanel
        title="Bestelleinstellungen"
        description="Schalter und Zeiten für Abholung und Lieferung (Vorbereitung für PR 2)."
      >
        <form action={updateOrderingSettings} className="space-y-5">
          <div className="grid gap-3">
            <label className="flex items-start gap-3 rounded-2xl border border-zinc-200 bg-zinc-50/80 p-4 text-sm text-zinc-700">
              <input
                className="mt-1"
                name="ordering_enabled"
                type="checkbox"
                defaultChecked={settings.ordering_enabled}
              />
              <span>
                <span className="block font-semibold text-zinc-900">
                  Online-Bestellung aktiv
                </span>
                <span className="mt-1 block text-zinc-500">
                  Erst aktivieren, wenn Speisekarte und Liefergebiete vollständig
                  sind.
                </span>
              </span>
            </label>
            <label className="flex items-center gap-3 text-sm text-zinc-700">
              <input
                name="pickup_enabled"
                type="checkbox"
                defaultChecked={settings.pickup_enabled}
              />
              Abholung erlauben
            </label>
            <label className="flex items-center gap-3 text-sm text-zinc-700">
              <input
                name="delivery_enabled"
                type="checkbox"
                defaultChecked={settings.delivery_enabled}
              />
              Lieferung erlauben
            </label>
            <label className="flex items-center gap-3 text-sm text-zinc-700">
              <input
                name="allow_preorders"
                type="checkbox"
                defaultChecked={settings.allow_preorders}
              />
              Vorbestellungen mit Wunschzeit erlauben
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Standard Abholzeit (Min.)">
              <input
                className={inputClass}
                name="default_pickup_minutes"
                type="number"
                min={1}
                defaultValue={settings.default_pickup_minutes}
              />
            </Field>
            <Field label="Standard Lieferzeit (Min.)">
              <input
                className={inputClass}
                name="default_delivery_minutes"
                type="number"
                min={1}
                defaultValue={settings.default_delivery_minutes}
              />
            </Field>
            <Field label="Zeitslot (Min.)">
              <input
                className={inputClass}
                name="slot_interval_minutes"
                type="number"
                min={1}
                defaultValue={settings.slot_interval_minutes}
              />
            </Field>
            <Field label="Mindestbestellwert (EUR)">
              <input
                className={inputClass}
                name="min_order"
                inputMode="decimal"
                defaultValue={centsToEuroInput(settings.min_order_cents)}
              />
            </Field>
          </div>

          <Field
            label="Pause-Hinweis"
            hint="Optionaler Text, wenn Bestellungen vorübergehend pausiert sind."
          >
            <textarea
              className={`${textareaClass} min-h-24`}
              name="pause_message"
              defaultValue={settings.pause_message ?? ""}
            />
          </Field>

          <SubmitButton>Einstellungen speichern</SubmitButton>
        </form>
      </AdminPanel>

      <AdminPanel title="Liefergebiet hinzufügen">
        <form
          action={createDeliveryZone}
          className="grid gap-4 md:grid-cols-2 lg:grid-cols-[1fr_120px_120px_120px_80px_auto]"
        >
          <Field label="Gebietsname">
            <input
              className={inputClass}
              name="name"
              required
              placeholder="Trier-Zentrum"
            />
          </Field>
          <Field label="PLZ (optional)">
            <input className={inputClass} name="postal_code" placeholder="54290" />
          </Field>
          <Field label="Liefergebühr (EUR)">
            <input
              className={inputClass}
              name="fee"
              inputMode="decimal"
              defaultValue="0,00"
            />
          </Field>
          <Field label="Mindestbestellwert (EUR)">
            <input
              className={inputClass}
              name="min_order"
              inputMode="decimal"
              defaultValue="0,00"
            />
          </Field>
          <Field label="Reihenfolge">
            <input
              className={inputClass}
              name="sort_order"
              type="number"
              defaultValue={zones.length + 1}
            />
          </Field>
          <div className="flex flex-col justify-end gap-2 md:pt-6">
            <label className="flex items-center gap-2 text-sm text-zinc-700">
              <input name="is_active" type="checkbox" defaultChecked />
              Aktiv
            </label>
            <SubmitButton>Hinzufügen</SubmitButton>
          </div>
        </form>
      </AdminPanel>

      <AdminPanel title="Liefergebiete">
        {zones.length === 0 ? (
          <EmptyState
            title="Noch keine Liefergebiete"
            description="Lege mindestens ein Gebiet mit Liefergebühr und Mindestbestellwert an."
          />
        ) : (
          <div className="grid gap-4">
            {zones.map((zone) => (
              <form
                key={zone.id}
                action={updateDeliveryZone}
                className="rounded-2xl border border-stone-200 bg-stone-50 p-4"
              >
                <input type="hidden" name="id" value={zone.id} />
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-[1fr_100px_110px_110px_80px_auto]">
                  <Field label="Gebietsname">
                    <input
                      className={inputClass}
                      name="name"
                      required
                      defaultValue={zone.name}
                    />
                  </Field>
                  <Field label="PLZ">
                    <input
                      className={inputClass}
                      name="postal_code"
                      defaultValue={zone.postal_code ?? ""}
                    />
                  </Field>
                  <Field label="Gebühr (EUR)">
                    <input
                      className={inputClass}
                      name="fee"
                      inputMode="decimal"
                      defaultValue={centsToEuroInput(zone.fee_cents)}
                    />
                  </Field>
                  <Field label="Minimum (EUR)">
                    <input
                      className={inputClass}
                      name="min_order"
                      inputMode="decimal"
                      defaultValue={centsToEuroInput(zone.min_order_cents)}
                    />
                  </Field>
                  <Field label="Reihenfolge">
                    <input
                      className={inputClass}
                      name="sort_order"
                      type="number"
                      defaultValue={zone.sort_order}
                    />
                  </Field>
                  <div className="flex flex-wrap items-end gap-2 md:pt-6">
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        name="is_active"
                        type="checkbox"
                        defaultChecked={zone.is_active}
                      />
                      Aktiv
                    </label>
                    <SubmitButton variant="secondary">Speichern</SubmitButton>
                    <button
                      formAction={deleteDeliveryZone}
                      className="rounded-xl bg-red-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-800"
                      type="submit"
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
    </div>
  );
}