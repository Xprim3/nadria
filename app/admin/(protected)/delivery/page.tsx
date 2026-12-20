import {
  createDeliveryZone,
  deleteDeliveryZone,
  updateDeliveryZone,
  updateOrderingSettings,
} from "@/app/admin/actions";
import {
  AdminBadge,
  AdminCheckbox,
  AdminEmptyState,
  AdminExpandableRow,
  AdminField,
  AdminInput,
  AdminInsetDividers,
  AdminPageHeader,
  AdminSection,
  AdminSubmitButton,
  AdminTextarea,
  adminFormActions,
  adminFormGrid,
} from "@/components/admin/ui";
import {
  getDeliveryZones,
  getOrderingSettings,
} from "@/lib/admin/data";
import { centsToEuroInput } from "@/lib/admin/euro";

export const metadata = { title: "Delivery & ordering" };
export const dynamic = "force-dynamic";

const checkboxInputClass =
  "mt-1 h-5 w-5 shrink-0 rounded border-border-strong text-admin-accent accent-admin-accent admin-focus-ring";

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

      <AdminSection
        title="Ordering settings"
        description="Toggles and prep times for pickup and delivery (prepares PR 2 storefront)."
      >
        <form action={updateOrderingSettings} className="space-y-5">
          <div className="divide-y divide-border">
            <label className="flex min-h-[44px] items-start gap-3 py-3 text-admin-body text-ink-muted">
              <input
                className={checkboxInputClass}
                name="ordering_enabled"
                type="checkbox"
                defaultChecked={settings.ordering_enabled}
              />
              <span>
                <span className="block font-semibold text-ink">
                  Online ordering enabled
                </span>
                <span className="mt-1 block">
                  Turn this on only after the menu and delivery zones are ready.
                </span>
              </span>
            </label>
            <div className="py-2">
              <AdminCheckbox
                name="pickup_enabled"
                label="Allow pickup"
                defaultChecked={settings.pickup_enabled}
              />
            </div>
            <div className="py-2">
              <AdminCheckbox
                name="delivery_enabled"
                label="Allow delivery"
                defaultChecked={settings.delivery_enabled}
              />
            </div>
            <div className="py-2">
              <AdminCheckbox
                name="allow_preorders"
                label="Allow preorders with requested time"
                defaultChecked={settings.allow_preorders}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <AdminField label="Default pickup prep (min)" id="default-pickup-min">
              <AdminInput
                id="default-pickup-min"
                name="default_pickup_minutes"
                type="number"
                min={1}
                defaultValue={settings.default_pickup_minutes}
              />
            </AdminField>
            <AdminField label="Default delivery prep (min)" id="default-delivery-min">
              <AdminInput
                id="default-delivery-min"
                name="default_delivery_minutes"
                type="number"
                min={1}
                defaultValue={settings.default_delivery_minutes}
              />
            </AdminField>
            <AdminField label="Time slot interval (min)" id="slot-interval">
              <AdminInput
                id="slot-interval"
                name="slot_interval_minutes"
                type="number"
                min={1}
                defaultValue={settings.slot_interval_minutes}
              />
            </AdminField>
            <AdminField label="Minimum order (EUR)" id="min-order">
              <AdminInput
                id="min-order"
                name="min_order"
                inputMode="decimal"
                defaultValue={centsToEuroInput(settings.min_order_cents)}
              />
            </AdminField>
          </div>

          <AdminField
            label="Pause message"
            hint="Optional text when ordering is temporarily paused."
            id="pause-message"
          >
            <AdminTextarea
              id="pause-message"
              className="min-h-24"
              name="pause_message"
              defaultValue={settings.pause_message ?? ""}
            />
          </AdminField>

          <AdminSubmitButton>Save ordering settings</AdminSubmitButton>
        </form>
      </AdminSection>

      <AdminSection title="Add delivery zone">
        <form
          action={createDeliveryZone}
          className="grid gap-4 md:grid-cols-2 lg:grid-cols-[1fr_120px_120px_120px_80px_auto]"
        >
          <AdminField label="Area name" id="new-zone-name">
            <AdminInput
              id="new-zone-name"
              name="name"
              required
              placeholder="Trier city center"
            />
          </AdminField>
          <AdminField label="Postal code (optional)" id="new-zone-plz">
            <AdminInput id="new-zone-plz" name="postal_code" placeholder="54290" />
          </AdminField>
          <AdminField label="Delivery fee (EUR)" id="new-zone-fee">
            <AdminInput
              id="new-zone-fee"
              name="fee"
              inputMode="decimal"
              defaultValue="0.00"
            />
          </AdminField>
          <AdminField label="Minimum order (EUR)" id="new-zone-min">
            <AdminInput
              id="new-zone-min"
              name="min_order"
              inputMode="decimal"
              defaultValue="0.00"
            />
          </AdminField>
          <AdminField label="Order" id="new-zone-sort">
            <AdminInput
              id="new-zone-sort"
              name="sort_order"
              type="number"
              defaultValue={zones.length + 1}
            />
          </AdminField>
          <div className="flex flex-col justify-end gap-2 md:pt-6">
            <AdminCheckbox name="is_active" label="Active" defaultChecked />
            <AdminSubmitButton>Add zone</AdminSubmitButton>
          </div>
        </form>
      </AdminSection>

      <AdminSection title="Delivery zones">
        {zones.length === 0 ? (
          <AdminEmptyState
            title="No delivery zones yet"
            description="Add at least one zone with a delivery fee and minimum order."
          />
        ) : (
          <AdminInsetDividers>
            {zones.map((zone) => (
              <AdminExpandableRow
                key={zone.id}
                summary={
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-ink">{zone.name}</p>
                      <p className="text-admin-body text-ink-muted">
                        {zone.postal_code ? `PLZ ${zone.postal_code}` : "All PLZ"}{" "}
                        ·{" "}
                        <span className="tabular-nums">
                          {centsToEuroInput(zone.fee_cents)} € fee
                        </span>
                      </p>
                    </div>
                    {!zone.is_active ? (
                      <AdminBadge variant="neutral">Inactive</AdminBadge>
                    ) : null}
                  </div>
                }
              >
                <form action={updateDeliveryZone} className="space-y-4">
                  <input type="hidden" name="id" value={zone.id} />
                  <div className={adminFormGrid}>
                    <AdminField label="Area name" id={`zone-name-${zone.id}`}>
                      <AdminInput
                        id={`zone-name-${zone.id}`}
                        name="name"
                        required
                        defaultValue={zone.name}
                      />
                    </AdminField>
                    <AdminField label="Postal code" id={`zone-plz-${zone.id}`}>
                      <AdminInput
                        id={`zone-plz-${zone.id}`}
                        name="postal_code"
                        defaultValue={zone.postal_code ?? ""}
                      />
                    </AdminField>
                    <AdminField label="Fee (EUR)" id={`zone-fee-${zone.id}`}>
                      <AdminInput
                        id={`zone-fee-${zone.id}`}
                        name="fee"
                        inputMode="decimal"
                        defaultValue={centsToEuroInput(zone.fee_cents)}
                      />
                    </AdminField>
                    <AdminField label="Min. order (EUR)" id={`zone-min-${zone.id}`}>
                      <AdminInput
                        id={`zone-min-${zone.id}`}
                        name="min_order"
                        inputMode="decimal"
                        defaultValue={centsToEuroInput(zone.min_order_cents)}
                      />
                    </AdminField>
                    <AdminField label="Order" id={`zone-sort-${zone.id}`}>
                      <AdminInput
                        id={`zone-sort-${zone.id}`}
                        name="sort_order"
                        type="number"
                        defaultValue={zone.sort_order}
                      />
                    </AdminField>
                    <AdminCheckbox
                      name="is_active"
                      label="Active"
                      defaultChecked={zone.is_active}
                    />
                  </div>
                  <div className={adminFormActions}>
                    <AdminSubmitButton variant="secondary">Save</AdminSubmitButton>
                    <AdminSubmitButton variant="danger" formAction={deleteDeliveryZone}>
                      Delete
                    </AdminSubmitButton>
                  </div>
                </form>
              </AdminExpandableRow>
            ))}
          </AdminInsetDividers>
        )}
      </AdminSection>
    </div>
  );
}