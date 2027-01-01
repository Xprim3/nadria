"use client";
import { useState, type FormEvent } from "react";
import { createNotice, updateNotice, deleteNotice } from "@/app/admin/actions";
import Image from "@/components/AppImage";
import type { Notice } from "@/lib/admin/data";
import { isStripNoticeKind, NOTICE_KIND_OPTIONS } from "@/lib/notice";
import {
  AdminButton,
  AdminBadge,
  AdminToggle,
  AdminFilterTabs,
  fileInputClass,
  inputClass,
} from "./ui";
import { AdminSheet } from "./ui/AdminSheet";
import { NoticeRichTextEditor } from "./NoticeRichTextEditor";

function dates(n: Notice) {
  const date = (v: string) =>
    new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(v.slice(0, 10) + "T12:00:00Z"));
  const a = n.starts_on,
    b = n.ends_on;
  return a && b
    ? date(a) + " – " + date(b)
    : a
      ? "From " + date(a)
      : b
        ? "Until " + date(b)
        : "No dates";
}
function NoticeFields({ notice: n }: { notice?: Notice }) {
  const [active, setActive] = useState(n?.is_active ?? true);
  const [kind, setKind] = useState(n?.kind ?? "strip");
  return (
    <>
      <div className="flex items-center justify-between rounded-xl border border-border bg-surface px-3 py-1 font-medium">
        Enabled
        <AdminToggle label="Enabled" checked={active} onChange={setActive} />
      </div>
      {active && <input type="hidden" name="is_active" value="on" />}
      <label className="block font-medium">
        Title
        <input
          required
          name="title"
          defaultValue={n?.title}
          className={inputClass + " mt-1"}
          placeholder="Holiday opening hours"
        />
      </label>
      <div className="grid grid-cols-2 gap-2">
        {(["starts_on", "ends_on"] as const).map((key) => (
          <label key={key} className="min-w-0 font-medium">
            {key === "starts_on" ? "Start date" : "End date"}
            <input
              name={key}
              type="date"
              defaultValue={n?.[key]?.slice(0, 10)}
              className={inputClass + " mt-1 min-w-0 appearance-none"}
            />
          </label>
        ))}
      </div>
      <p className="text-xs text-ink-muted">
        Dates appear on the notice. They do not automatically publish or hide
        it.
      </p>
      <label className="block font-medium">
        Placement
        <select
          className={inputClass + " mt-1"}
          name="kind"
          value={kind}
          onChange={(e) => setKind(e.target.value)}
        >
          {NOTICE_KIND_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </label>
      {kind === "hero" && (
        <p className="text-sm text-amber-900">
          The current homepage does not display hero notices.
        </p>
      )}
      <div>
        <p className="mb-2 font-medium">Message</p>
        <NoticeRichTextEditor name="body" defaultValue={n?.body} />
      </div>
      {n?.imageUrl && (
        <div className="relative aspect-video overflow-hidden rounded-xl">
          <Image
            src={n.imageUrl}
            alt={n.title}
            fill
            sizes="400px"
            className="object-cover"
          />
        </div>
      )}
      <label className="block font-medium">
        {n?.imageUrl ? "Replace image" : "Image"}
        <input
          name="image"
          type="file"
          accept="image/*"
          className={fileInputClass + " mt-2 block w-full min-w-0"}
        />
      </label>
    </>
  );
}
export function NoticesManager({
  notices,
  enabled,
}: {
  notices: Notice[];
  enabled: boolean;
}) {
  const [tab, setTab] = useState("all");
  const [current, setCurrent] = useState<Notice>();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const shown = enabled
    ? notices
        .filter((n) => n.is_active && isStripNoticeKind(n.kind))
        .slice(0, 3)
    : [];
  const visible = (n: Notice) => shown.includes(n);
  const rows = notices.filter(
    (n) => tab === "all" || (tab === "shown" ? visible(n) : !visible(n)),
  );
  function edit(n?: Notice) {
    setCurrent(n);
    setMounted(true);
    setOpen(true);
    setError("");
    setMessage("");
    setDeleting(false);
  }
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const data = new FormData(e.currentTarget);
    if (!deleting) {
      if (!String(data.get("title") ?? "").trim()) {
        setError("Enter a title.");
        return;
      }
      const a = data.get("starts_on"),
        b = data.get("ends_on");
      if (a && b && a > b) {
        setError("The end date must be on or after the start date.");
        return;
      }
    }
    setError("");
    setBusy(true);
    try {
      const action = deleting
        ? deleteNotice
        : current
          ? updateNotice
          : createNotice;
      await action(data);
      setOpen(false);
      setTab("all");
      setMessage(deleting ? "Notice deleted." : "Notice saved.");
    } catch {
      setError(
        "The change could not be saved. Check your connection and try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <header className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">Notices</h1>
        <AdminButton variant="primary" onClick={() => edit()}>
          + Add notice
        </AdminButton>
      </header>
      <section className="rounded-2xl border border-border bg-surface p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">Homepage strip</h2>
          <AdminBadge variant={enabled ? "success" : "neutral"}>
            {enabled ? "Enabled" : "Off"}
          </AdminBadge>
        </div>
        <p className="mt-2 text-sm text-ink-muted">
          {!enabled
            ? "Turn on Notices in Settings to show the strip."
            : !shown.length
              ? "No active strip notices. The homepage currently shows a sample weekend special."
              : "The three newest enabled strip notices appear on the homepage."}
        </p>
        <div
          className="mt-4 flex gap-2"
          aria-label={shown.length + " of 3 slots filled"}
        >
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className={`h-1.5 flex-1 rounded-full ${shown[i] ? "bg-admin-accent" : "bg-stone-200"}`}
            />
          ))}
        </div>
      </section>
      <AdminFilterTabs
        activeId={tab}
        onChange={setTab}
        className="max-sm:gap-1 max-sm:[&_button]:px-2 max-sm:[&_button]:text-xs"
        tabs={[
          { id: "all", label: "All", count: notices.length },
          { id: "shown", label: "Shown", count: shown.length },
          {
            id: "other",
            label: "Not shown",
            count: notices.length - shown.length,
          },
        ]}
      />
      {message && (
        <p role="status" className="text-sm text-emerald-800">
          {message}
        </p>
      )}
      <section className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
        {!rows.length && (
          <p className="p-6 text-center text-sm text-ink-muted">
            {notices.length
              ? "No notices in this view."
              : "Add your first notice."}
          </p>
        )}
        {rows.map((n) => {
          const strip = isStripNoticeKind(n.kind);
          const label = !n.is_active
            ? "Hidden"
            : !strip
              ? "Unused"
              : !enabled
                ? "Strip off"
                : visible(n)
                  ? "Shown"
                  : "Outside top 3";
          return (
            <button
              key={n.id}
              type="button"
              onClick={() => edit(n)}
              aria-label={"Edit " + n.title}
              className="admin-focus-ring grid w-full grid-cols-[44px_minmax(0,1fr)_16px] items-center gap-3 p-3 text-left hover:bg-stone-50 sm:grid-cols-[64px_minmax(0,1fr)_auto_18px] sm:p-4"
            >
              <span className="relative grid aspect-square place-items-center overflow-hidden rounded-xl bg-admin-accent-soft text-admin-accent">
                {n.imageUrl ? (
                  <Image
                    src={n.imageUrl}
                    alt=""
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                ) : (
                  <svg
                    width="22"
                    height="22"
                    aria-hidden
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                  >
                    <path d="M3 9h5l12-5v16L8 15H3zM8 9v6m-3 0 2 6h3l-2-6" />
                  </svg>
                )}
              </span>
              <span className="min-w-0">
                <span className="block break-words font-semibold">
                  {n.title}
                </span>
                <span className="mt-1 block text-xs text-ink-muted sm:text-sm">
                  {strip ? "Strip" : "Hero"} · {dates(n)}
                </span>
              </span>
              <span className="col-start-2 sm:col-start-3">
                <AdminBadge
                  variant={
                    visible(n) ? "success" : n.is_active ? "warning" : "neutral"
                  }
                >
                  {label}
                </AdminBadge>
              </span>
              <svg
                aria-hidden
                className="col-start-3 row-start-1 row-end-3 text-ink-muted sm:col-start-4 sm:row-end-2"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="m9 6 6 6-6 6" />
              </svg>
            </button>
          );
        })}
      </section>
      <AdminSheet
        onExitComplete={() => setMounted(false)}
        open={open}
        onClose={() => {
          if (!busy) setOpen(false);
        }}
        title={
          deleting ? "Delete notice?" : current ? "Edit notice" : "Add notice"
        }
        footer={
          <>
            <AdminButton
              variant="secondary"
              disabled={busy}
              onClick={() => (deleting ? setDeleting(false) : setOpen(false))}
            >
              Cancel
            </AdminButton>
            <AdminButton
              type="submit"
              form="notice-edit"
              variant={deleting ? "danger" : "primary"}
              pending={busy}
            >
              {deleting ? "Delete permanently" : "Save"}
            </AdminButton>
          </>
        }
      >
        {mounted && (
          <form id="notice-edit" onSubmit={save} className="space-y-4 text-sm">
            {current && <input type="hidden" name="id" value={current.id} />}
            <fieldset
              hidden={deleting}
              disabled={deleting || busy}
              className="min-w-0 space-y-4"
            >
              <NoticeFields notice={current} />
              {current && (
                <AdminButton
                  variant="dangerSoft"
                  onClick={() => {
                    setDeleting(true);
                    setError("");
                  }}
                >
                  Delete notice
                </AdminButton>
              )}
            </fieldset>
            {deleting && (
              <p className="break-words">
                Delete “{current?.title}” and its image? This cannot be undone.
              </p>
            )}
            {error && (
              <p role="alert" className="text-red-800">
                {error}
              </p>
            )}
          </form>
        )}
      </AdminSheet>
    </div>
  );
}
