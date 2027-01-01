"use client";
import { AlertToneFields } from "./AlertToneFields";
import { saveTones } from "@/lib/admin/alert-tones";
import { useState, type FormEvent } from "react";
import { unstable_rethrow } from "next/navigation";
import { updateRestaurantSettings } from "@/app/admin/actions";
import type { Restaurant } from "@/lib/admin/data";
import { isSafeHttpsUrlForRender } from "@/lib/validate-https-url";
import {
  AdminButton,
  AdminBadge,
  AdminToggle,
  inputClass,
  textareaClass,
} from "./ui";
import { AdminSheet } from "./ui/AdminSheet";
import {
  IconBellAlert,
  IconPickup,
  IconMapPin,
  IconExternal,
  IconNotice,
  IconMenu,
  IconChevronRight,
} from "./icons";

const sections = [
  { id: "profile", title: "Restaurant profile", icon: IconPickup },
  { id: "contact", title: "Contact & location", icon: IconMapPin },
  { id: "tones", title: "Alert tones", icon: IconBellAlert },
  { id: "social", title: "Social media", icon: IconExternal },
  { id: "visibility", title: "Website visibility", icon: IconNotice },
  { id: "legal", title: "Legal pages", icon: IconMenu },
] as const;
type Section = (typeof sections)[number];

function Fields({
  section,
  restaurant: r,
}: {
  section: Section;
  restaurant: Restaurant;
}) {
  const [show, setShow] = useState(r.show_notices);
  function field(key: keyof Restaurant, label: string, type = "text") {
    return (
      <label className="block min-w-0 text-sm font-medium">
        {label}
        <input
          className={inputClass + " mt-1"}
          type={type}
          required={key === "name"}
          name={key}
          placeholder={type === "url" ? "https://" : undefined}
          defaultValue={String(r[key] ?? "")}
        />
      </label>
    );
  }
  function area(key: keyof Restaurant, label: string) {
    return (
      <label className="block text-sm font-medium">
        {label}
        <textarea
          name={key}
          rows={7}
          className={textareaClass + " mt-1 leading-relaxed"}
          defaultValue={String(r[key] ?? "")}
        />
      </label>
    );
  }
  switch (section.id) {
    case "profile":
      return (
        <>
          {field("name", "Restaurant name")}
          {area("story", "About text · German")}
          <p>
            Separate paragraphs with a blank line. Manage About photos in
            Gallery.
          </p>
        </>
      );
    case "contact":
      return (
        <>
          {field("phone", "Phone", "tel")}
          {field("email", "Public email", "email")}
          {field("address_line", "Street and number")}
          <div className="grid grid-cols-[2fr_3fr] gap-3">
            {field("postal_code", "Postal code")}
            {field("city", "City")}
          </div>
          {field("country", "Country")}
          {field("maps_url", "Maps link", "url")}
          <p>
            These details appear on the website and in confirmations. Changing
            the public email keeps your verified sender address unchanged.
          </p>
        </>
      );
    case "social":
      return (
        <>
          {field("social_instagram", "Instagram", "url")}
          {field("social_facebook", "Facebook", "url")}
          <p>
            These links identify your profiles to search engines. They don’t add
            buttons to the homepage.
          </p>
        </>
      );
    case "visibility":
      return (
        <>
          <div className="flex items-center justify-between rounded-xl border border-border bg-surface px-3 py-2 font-semibold">
            Homepage notices
            <AdminToggle
              label="Homepage notices"
              checked={show}
              onChange={setShow}
            />
            {show && <input type="hidden" name="show_notices" value="on" />}
          </div>
          <p>
            Manage individual announcements in Notices. Turn this off to hide
            the entire strip, including its sample message.
          </p>
        </>
      );
    case "legal":
      return (
        <>
          <p>
            Changes apply to your public legal pages. Empty fields use the site
            defaults. An empty Impressum displays a placeholder.
          </p>
          {area("impressum_content", "Impressum")}
          {area("datenschutz_content", "Datenschutz")}
          {area("agb_content", "AGB")}
        </>
      );
  }
}

export function SettingsManager({ restaurant: r }: { restaurant: Restaurant }) {
  const [section, edit] = useState<Section>();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const summary = {
    tones: "Orders and reservations · This browser",
    profile: r.name,
    contact:
      [r.address_line, r.city].filter(Boolean).join(", ") ||
      "Phone, email and directions",
    social:
      [r.social_instagram && "Instagram", r.social_facebook && "Facebook"]
        .filter(Boolean)
        .join(" · ") || "Add social profiles",
    visibility: "Homepage notices",
    legal: "Impressum, Datenschutz and AGB",
  };
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!section || busy) return;
    const data = new FormData(e.currentTarget);
    for (const key of ["maps_url", "social_instagram", "social_facebook"]) {
      const value = String(data.get(key) ?? "").trim();
      if (value && !isSafeHttpsUrlForRender(value)) {
        setError("Use an HTTPS link or leave the field blank.");
        return;
      }
    }
    if (section.id === "profile" && !String(data.get("name") ?? "").trim()) {
      setError("Enter a restaurant name.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      if (section.id === "tones") saveTones(data);
      else await updateRestaurantSettings(data);
      setOpen(false);
      setNotice(section.title + " saved.");
    } catch (err) {
      unstable_rethrow(err);
      setError("Could not save your changes. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
      {notice && (
        <p role="status" className="text-sm text-emerald-800">
          {notice}
        </p>
      )}
      {(
        [
          ["Restaurant", sections.slice(0, 3)],
          ["Website", sections.slice(3)],
        ] as const
      ).map(([label, rows]) => (
        <section key={String(label)}>
          <h2 className="mb-2 text-sm font-semibold text-ink-muted">
            {String(label)}
          </h2>
          <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
            {rows.map((item) => (
              <button
                type="button"
                key={item.id}
                aria-label={item.title}
                onClick={() => {
                  edit(item);
                  setOpen(true);
                  setNotice("");
                  setError("");
                }}
                className="admin-focus-ring flex w-full items-center gap-3 p-4 text-left hover:bg-stone-50 sm:gap-4 sm:p-5"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-admin-accent-soft text-admin-accent">
                  <item.icon className="size-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{item.title}</span>
                  <span className="mt-1 block truncate text-sm text-ink-muted">
                    {summary[item.id]}
                  </span>
                </span>
                {item.id === "visibility" && (
                  <AdminBadge variant={r.show_notices ? "success" : "neutral"}>
                    {r.show_notices ? "On" : "Off"}
                  </AdminBadge>
                )}
                {item.id === "legal" && !r.impressum_content?.trim() && (
                  <AdminBadge variant="warning">Review</AdminBadge>
                )}
                <IconChevronRight className="size-4 shrink-0 text-ink-muted" />
              </button>
            ))}
          </div>
        </section>
      ))}
      <AdminSheet
        title={section?.title ?? "Settings"}
        open={open}
        onExitComplete={() => edit(undefined)}
        onClose={() => {
          if (!busy) setOpen(false);
        }}
        footer={
          <>
            <AdminButton
              disabled={busy}
              variant="secondary"
              onClick={() => setOpen(false)}
            >
              Cancel
            </AdminButton>
            <AdminButton
              form="settings-form"
              type="submit"
              variant="primary"
              pending={busy}
            >
              Save
            </AdminButton>
          </>
        }
      >
        {section && (
          <form id="settings-form" onSubmit={save} className="space-y-4">
            <input type="hidden" name="section" value={section.id} />
            <fieldset
              disabled={busy}
              className="min-w-0 space-y-4 [&_p]:text-sm [&_p]:text-ink-muted"
            >
              {section.id === "tones" ? (
                <AlertToneFields open={open} />
              ) : (
                <Fields section={section} restaurant={r} />
              )}
            </fieldset>
            {error && (
              <p role="alert" className="text-sm text-red-800">
                {error}
              </p>
            )}
          </form>
        )}
      </AdminSheet>
    </div>
  );
}
