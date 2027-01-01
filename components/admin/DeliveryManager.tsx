"use client";
import { useState, type FormEvent } from "react";
import {
  createDeliveryZone,
  updateDeliveryZone,
  deleteDeliveryZone,
  updateOrderingSettings,
} from "@/app/admin/actions";
import type { DeliveryZone, OrderingSettings } from "@/lib/admin/data";
import { AdminButton, AdminToggle, inputClass, textareaClass } from "./ui";
import { AdminSheet } from "./ui/AdminSheet";
import { centsToEuroInput } from "@/lib/admin/euro";
import { formatPriceCentsDe as money } from "@/lib/format";
import { deliveryZonePostalCodes } from "@/lib/ordering/delivery-zone-postal";

function Toggle({
  name,
  label,
  initial,
}: {
  name: string;
  label: string;
  initial: boolean;
}) {
  const [on, set] = useState(initial);
  return (
    <div className="flex items-center justify-between gap-3 py-1 text-sm font-medium">
      {label}
      <AdminToggle checked={on} label={label} onChange={set} />
      {on && <input type="hidden" name={name} value="on" />}
    </div>
  );
}
function Amount({
  label,
  cents,
  name,
}: {
  label: string;
  cents: number;
  name: string;
}) {
  return (
    <label className="min-w-0">
      {label} (€)
      <input
        required
        className={inputClass}
        name={name}
        inputMode="decimal"
        pattern="[0-9]+([.,][0-9]{1,2})?"
        title="Enter euros with up to two decimals"
        defaultValue={centsToEuroInput(cents)}
      />
    </label>
  );
}
function Status({ on }: { on: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-xs font-medium ${on ? "bg-emerald-50 text-emerald-800" : "bg-stone-100 text-stone-600"}`}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {on ? "Enabled" : "Off"}
    </span>
  );
}
function OrderingForm({ s }: { s: OrderingSettings }) {
  return (
    <>
      <div className="divide-y divide-border rounded-xl border border-border bg-surface px-3">
        <Toggle
          name="ordering_enabled"
          label="Online ordering"
          initial={s.ordering_enabled}
        />
        <Toggle
          name="pickup_enabled"
          label="Pickup"
          initial={s.pickup_enabled}
        />
        <Toggle
          name="delivery_enabled"
          label="Delivery"
          initial={s.delivery_enabled}
        />
        <Toggle
          name="allow_preorders"
          label="Preorders"
          initial={s.allow_preorders}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        {(
          [
            ["default_pickup_minutes", "Pickup (min)"],
            ["default_delivery_minutes", "Delivery (min)"],
            ["slot_interval_minutes", "Time slots (min)"],
          ] as const
        ).map(([name, label]) => (
          <label key={name}>
            {label}
            <input
              className={inputClass}
              required
              type="number"
              min={1}
              name={name}
              defaultValue={s[name]}
            />
          </label>
        ))}
        <Amount name="min_order" label="Minimum" cents={s.min_order_cents} />
      </div>
      <p className="text-xs text-ink-muted">
        The minimum applies to pickup and delivery. A higher zone minimum takes
        priority.
      </p>
      <label className="block">
        Pause message
        <textarea
          className={textareaClass}
          name="pause_message"
          defaultValue={s.pause_message ?? ""}
        />
      </label>
    </>
  );
}
function ZoneForm({
  zone,
  position,
  minimum,
}: {
  zone?: DeliveryZone;
  position: number;
  minimum: number;
}) {
  const [postal, setPostal] = useState(zone?.postal_code ?? "");
  return (
    <>
      {zone && <input type="hidden" name="id" value={zone.id} />}
      <label className="block">
        Area name
        <input
          className={inputClass}
          name="name"
          required
          pattern=".*\S.*"
          defaultValue={zone?.name}
        />
      </label>
      <label className="block">
        Postal codes
        <input
          className={inputClass}
          name="postal_code"
          placeholder="54293, 54292"
          value={postal}
          onChange={(e) => setPostal(e.target.value)}
        />
      </label>
      <p
        className={
          postal.replace(/[\s,;]/g, "")
            ? "text-xs text-ink-muted"
            : "text-sm text-amber-900"
        }
      >
        {postal.replace(/[\s,;]/g, "")
          ? "Separate codes with commas or semicolons."
          : "No postal codes entered. This zone will match every postal code when enabled."}
      </p>
      <div className="grid grid-cols-2 gap-3">
        <Amount label="Delivery fee" name="fee" cents={zone?.fee_cents ?? 0} />
        <Amount
          label="Minimum"
          name="min_order"
          cents={zone?.min_order_cents ?? 0}
        />
      </div>
      <p className="text-xs text-ink-muted">
        Global minimum {money(minimum)}. Checkout uses the higher minimum.
      </p>
      <label className="block">
        Sort order
        <input
          className={inputClass}
          type="number"
          required
          name="sort_order"
          defaultValue={zone?.sort_order ?? position}
        />
      </label>
      <Toggle
        label="Zone enabled"
        name="is_active"
        initial={zone?.is_active ?? true}
      />
    </>
  );
}
type Editor = "settings" | "new" | DeliveryZone;
export function DeliveryManager({
  settings: s,
  zones,
}: {
  settings: OrderingSettings;
  zones: DeliveryZone[];
}) {
  const [editor, setEditor] = useState<Editor>("new");
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const zone = typeof editor === "object" ? editor : undefined;
  const active = zones.filter((z) => z.is_active);
  const filtered = zones.filter((z) =>
    (z.name + " " + (z.postal_code ?? ""))
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  function edit(next: Editor) {
    setEditor(next);
    setConfirm(false);
    setError("");
    setMessage("");
    setOpen(true);
  }
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const data = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    try {
      const action =
        editor === "settings"
          ? updateOrderingSettings
          : zone
            ? confirm
              ? deleteDeliveryZone
              : updateDeliveryZone
            : createDeliveryZone;
      await action(data);
      setOpen(false);
      setMessage(
        confirm
          ? "Zone deleted."
          : editor === "settings"
            ? "Ordering settings saved."
            : "Zone saved.",
      );
    } catch {
      setError("Could not save changes. Check the fields and try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">Delivery</h1>
        <AdminButton variant="secondary" onClick={() => edit("settings")}>
          Ordering settings
        </AdminButton>
      </header>
      <section className="rounded-2xl border border-border bg-surface">
        <div className="flex items-center justify-between border-b border-border p-4">
          <h2 className="font-semibold">Online ordering</h2>
          <Status on={s.ordering_enabled} />
        </div>
        <div className="grid grid-cols-2 gap-4 p-4 sm:grid-cols-4">
          {[
            [
              "Pickup",
              s.pickup_enabled ? s.default_pickup_minutes + " min" : "Off",
            ],
            [
              "Delivery",
              s.delivery_enabled ? s.default_delivery_minutes + " min" : "Off",
            ],
            [
              "Preorders",
              s.allow_preorders
                ? "Every " + s.slot_interval_minutes + " min"
                : "Off",
            ],
            ["Global minimum", money(s.min_order_cents)],
          ].map(([label, value]) => (
            <div key={label}>
              <p className="text-xs text-ink-muted">{label}</p>
              <p className="mt-1 font-semibold tabular-nums">{value}</p>
            </div>
          ))}
        </div>
        {!s.ordering_enabled && (
          <p className="px-4 pb-4 text-sm text-ink-muted">
            Ordering is off. {s.pause_message}
          </p>
        )}
      </section>
      {message && (
        <p role="status" className="text-sm text-emerald-800">
          {message}
        </p>
      )}
      <section className="rounded-2xl border border-border bg-surface">
        <div className="flex items-center justify-between gap-2 p-4">
          <div>
            <h2 className="text-lg font-semibold">Delivery zones</h2>
            <p className="text-xs text-ink-muted">
              {active.length} of {zones.length} enabled
            </p>
          </div>
          <AdminButton variant="primary" onClick={() => edit("new")}>
            + Add zone
          </AdminButton>
        </div>
        <div className="px-4 pb-4">
          <input
            type="search"
            aria-label="Search delivery zones"
            className={inputClass}
            placeholder="Search area or postal code…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        {active
          .slice(0, -1)
          .some((z) => !deliveryZonePostalCodes(z).length) && (
          <p className="bg-amber-50 p-4 text-sm text-amber-900">
            An unrestricted zone comes before other enabled zones. Move it last
            so specific postal codes can match first.
          </p>
        )}
        <div className="hidden grid-cols-[2fr_1fr_1fr_1fr_44px] gap-3 bg-stone-50 px-4 py-2 text-xs font-medium text-ink-muted md:grid">
          <span>Area / postal codes</span>
          <span>Delivery fee</span>
          <span>Minimum</span>
          <span>Status</span>
        </div>
        {filtered.map((z) => (
          <button
            type="button"
            key={z.id}
            onClick={() => edit(z)}
            aria-label={"Edit " + z.name}
            className="grid w-full grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-3 gap-y-2 border-t border-border p-4 text-left hover:bg-stone-50 md:grid-cols-[2fr_1fr_1fr_1fr_44px]"
          >
            <span className="min-w-0 break-words">
              <span className="block font-semibold">{z.name}</span>
              <span className="block text-sm text-ink-muted">
                {deliveryZonePostalCodes(z).join(", ") || "All postal codes"}
              </span>
            </span>
            <span className="col-start-2 row-start-1 md:col-start-4">
              <Status on={z.is_active} />
            </span>
            <span className="col-start-3 row-start-1 justify-self-end text-ink-muted md:col-start-5">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden
              >
                <path d="m9 6 6 6-6 6" />
              </svg>
            </span>
            <span className="col-span-full flex gap-5 text-sm font-medium tabular-nums md:contents">
              <span className="md:col-start-2 md:row-start-1">
                <span className="text-ink-muted md:hidden">Fee </span>
                {money(z.fee_cents)}
              </span>
              <span className="md:col-start-3 md:row-start-1">
                <span className="text-ink-muted md:hidden">Min. </span>
                {money(Math.max(s.min_order_cents, z.min_order_cents))}
              </span>
            </span>
          </button>
        ))}
        {!filtered.length && (
          <p className="p-5 text-center text-sm text-ink-muted">
            {zones.length
              ? "No matching zones."
              : "Add your first delivery zone."}
          </p>
        )}
      </section>
      <AdminSheet
        open={open}
        title={
          editor === "settings"
            ? "Ordering settings"
            : confirm
              ? "Delete zone?"
              : zone
                ? "Edit zone"
                : "Add zone"
        }
        onClose={() => {
          if (!busy) setOpen(false);
        }}
        footer={
          <>
            <AdminButton
              variant="secondary"
              disabled={busy}
              onClick={() => (confirm ? setConfirm(false) : setOpen(false))}
            >
              Cancel
            </AdminButton>
            <AdminButton
              type="submit"
              form="delivery-editor"
              variant={confirm ? "danger" : "primary"}
              pending={busy}
            >
              {confirm ? "Delete zone" : "Save"}
            </AdminButton>
          </>
        }
      >
        <form
          id="delivery-editor"
          key={(zone?.id ?? String(editor)) + String(open)}
          onSubmit={save}
          className="space-y-4 text-sm font-medium [&_input]:mt-1 [&_textarea]:mt-1"
        >
          <fieldset
            disabled={busy || confirm}
            hidden={confirm}
            className="min-w-0 space-y-4"
          >
            {editor === "settings" ? (
              <OrderingForm s={s} />
            ) : (
              <ZoneForm
                zone={zone}
                minimum={s.min_order_cents}
                position={zones.length + 1}
              />
            )}
            {zone && (
              <AdminButton
                variant="dangerSoft"
                onClick={() => setConfirm(true)}
              >
                Delete zone
              </AdminButton>
            )}
          </fieldset>
          {confirm && zone && (
            <>
              <input type="hidden" name="id" value={zone.id} />
              <p>
                Remove {zone.name} from delivery zones? This cannot be undone.
              </p>
            </>
          )}
          {error && (
            <p role="alert" className="text-red-800">
              {error}
            </p>
          )}
        </form>
      </AdminSheet>
    </div>
  );
}
