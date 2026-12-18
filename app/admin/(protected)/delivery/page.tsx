import {
  createDeliveryZone,
  deleteDeliveryZone,
  updateDeliveryZone,
  updateOrderingSettings,
} from "@/app/admin/actions";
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
import { SubmitButton } from "@/components/admin/SubmitButton";
import {
  getDeliveryZones,
  getOrderingSettings,
} from "@/lib/admin/data";
import { centsToEuroInput } from "@/lib/admin/euro";

export const metadata = { title: "Delivery & ordering" };
export const dynamic = "force-dynamic";

export default async function AdminDeliveryPage() {
  const [zones, settings] = await Promise.all([
    getDeliveryZones(),
    getOrderingSettings(),
  ]);

  return (
    <div className="space-y-10">
      <AdminPageHeader
        title="Delivery & ordering settings"
        description="Manage delivery zones and switches for online ordering. Ordering stays off by default until you turn it on."
      />

      <AdminPanel
        title="Ordering settings"
        description="Toggles and prep times for pickup and delivery (prepares PR 2 storefront)."
      >
        <form action={updateOrderingSettings} className="space-y-5">
          <div className="grid gap-3">
            <label className="flex min-h-[44px] items-start gap-3 border-b border-[#e7e5e4] py-3 text-sm text-[#57534e] last:border-b-0">
              <input
                className="mt-1"
                name="ordering_enabled"
                type="checkbox"
                defaultChecked={settings.ordering_enabled}
              />
              <span>
                <span className="block font-semibold text-[#1c1917]">
                  Online ordering enabled
                </span>
                <span className="mt-1 block text-[#57534e]">
                  Turn this on only after the menu and delivery zones are ready.
                </span>
              </span>
            </label>
            <label className="flex min-h-[44px] items-center gap-3 border-b border-[#e7e5e4] py-2 text-sm text-[#57534e] last:border-b-0">
              <input
                name="pickup_enabled"
                type="checkbox"
                defaultChecked={settings.pickup_enabled}
              />
              Allow pickup
            </label>
            <label className="flex min-h-[44px] items-center gap-3 border-b border-[#e7e5e4] py-2 text-sm text-[#57534e] last:border-b-0">
              <input
                name="delivery_enabled"
                type="checkbox"
                defaultChecked={settings.delivery_enabled}
              />
              Allow delivery
            </label>
            <label className="flex min-h-[44px] items-center gap-3 border-b border-[#e7e5e4] py-2 text-sm text-[#57534e] last:border-b-0">
              <input
                name="allow_preorders"
                type="checkbox"
                defaultChecked={settings.allow_preorders}
              />
              Allow preorders with requested time
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Default pickup prep (min)">
              <input
                className={inputClass}
                name="default_pickup_minutes"
                type="number"
                min={1}
                defaultValue={settings.default_pickup_minutes}
              />
            </Field>
            <Field label="Default delivery prep (min)">
              <input
                className={inputClass}
                name="default_delivery_minutes"
                type="number"
                min={1}
                defaultValue={settings.default_delivery_minutes}
              />
            </Field>
            <Field label="Time slot interval (min)">
              <input
                className={inputClass}
                name="slot_interval_minutes"
                type="number"
                min={1}
                defaultValue={settings.slot_interval_minutes}
              />
            </Field>
            <Field label="Minimum order (EUR)">
              <input
                className={inputClass}
                name="min_order"
                inputMode="decimal"
                defaultValue={centsToEuroInput(settings.min_order_cents)}
              />
            </Field>
          </div>

          <Field
            label="Pause message"
            hint="Optional text when ordering is temporarily paused."
          >
            <textarea
              className={`${textareaClass} min-h-24`}
              name="pause_message"
              defaultValue={settings.pause_message ?? ""}
            />
          </Field>

          <SubmitButton>Save ordering settings</SubmitButton>
        </form>
      </AdminPanel>

      <AdminPanel title="Add delivery zone">
        <form
          action={createDeliveryZone}
          className="grid gap-4 md:grid-cols-2 lg:grid-cols-[1fr_120px_120px_120px_80px_auto]"
        >
          <Field label="Area name">
            <input
              className={inputClass}
              name="name"
              required
              placeholder="Trier city center"
            />
          </Field>
          <Field label="Postal code (optional)">
            <input className={inputClass} name="postal_code" placeholder="54290" />
          </Field>
          <Field label="Delivery fee (EUR)">
            <input
              className={inputClass}
              name="fee"
              inputMode="decimal"
              defaultValue="0.00"
            />
          </Field>
          <Field label="Minimum order (EUR)">
            <input
              className={inputClass}
              name="min_order"
              inputMode="decimal"
              defaultValue="0.00"
            />
          </Field>
          <Field label="Order">
            <input
              className={inputClass}
              name="sort_order"
              type="number"
              defaultValue={zones.length + 1}
            />
          </Field>
          <div className="flex flex-col justify-end gap-2 md:pt-6">
            <label className="flex min-h-[44px] items-center gap-2 text-sm text-[#57534e]">
              <input name="is_active" type="checkbox" defaultChecked />
              Active
            </label>
            <SubmitButton>Add zone</SubmitButton>
          </div>
        </form>
      </AdminPanel>

      <AdminPanel title="Delivery zones">
        {zones.length === 0 ? (
          <EmptyState
            title="No delivery zones yet"
            description="Add at least one zone with a delivery fee and minimum order."
          />
        ) : (
          <AdminInsetDividers>
            {zones.map((zone) => (
              <AdminExpandableRow
                key={zone.id}
                summary={
                  <div>
                    <p className="font-semibold text-[#1c1917]">{zone.name}</p>
                    <p className="text-sm text-[#57534e]">
                      {zone.postal_code ? `PLZ ${zone.postal_code}` : "All PLZ"} ·{" "}
                      <span className="tabular-nums">
                        {centsToEuroInput(zone.fee_cents)} € fee
                      </span>
                      {!zone.is_active ? " · Inactive" : ""}
                    </p>
                  </div>
                }
              >
                <form action={updateDeliveryZone} className="space-y-4">
                  <input type="hidden" name="id" value={zone.id} />
                  <div className={adminFormGrid}>
                    <Field label="Area name">
                      <input
                        className={inputClass}
                        name="name"
                        required
                        defaultValue={zone.name}
                      />
                    </Field>
                    <Field label="Postal code">
                      <input
                        className={inputClass}
                        name="postal_code"
                        defaultValue={zone.postal_code ?? ""}
                      />
                    </Field>
                    <Field label="Fee (EUR)">
                      <input
                        className={inputClass}
                        name="fee"
                        inputMode="decimal"
                        defaultValue={centsToEuroInput(zone.fee_cents)}
                      />
                    </Field>
                    <Field label="Min. order (EUR)">
                      <input
                        className={inputClass}
                        name="min_order"
                        inputMode="decimal"
                        defaultValue={centsToEuroInput(zone.min_order_cents)}
                      />
                    </Field>
                    <Field label="Order">
                      <input
                        className={inputClass}
                        name="sort_order"
                        type="number"
                        defaultValue={zone.sort_order}
                      />
                    </Field>
                    <label className="flex min-h-[44px] items-center gap-2 text-sm text-[#57534e]">
                      <input
                        name="is_active"
                        type="checkbox"
                        defaultChecked={zone.is_active}
                      />
                      Active
                    </label>
                  </div>
                  <div className={adminFormActions}>
                    <SubmitButton variant="secondary">Save</SubmitButton>
                    <SubmitButton variant="danger" formAction={deleteDeliveryZone}>
                      Delete
                    </SubmitButton>
                  </div>
                </form>
              </AdminExpandableRow>
            ))}
          </AdminInsetDividers>
        )}
      </AdminPanel>
    </div>
  );
}