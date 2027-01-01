"use client";
import { useEffect, useState, type FormEvent } from "react";
import { unstable_rethrow } from "next/navigation";
import {
  createPromoPosterFromForm,
  deletePromoPoster,
  updatePromoPoster,
} from "@/app/admin/actions";
import type { PromoPoster } from "@/lib/admin/data";
import { promoPosterSelectionErrors } from "@/lib/promo-poster-upload";
import { isSafeHttpsUrlForRender } from "@/lib/validate-https-url";
import Image from "@/components/AppImage";
import {
  AdminButton,
  AdminBadge,
  AdminToggle,
  inputClass,
  fileInputClass,
} from "./ui";
import { AdminSheet } from "./ui/AdminSheet";

function Art({ src }: { src: string | null }) {
  return (
    <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-stone-100">
      {src ? (
        <Image
          alt="Promo poster"
          src={src}
          fill
          unoptimized={src.startsWith("blob:")}
          sizes="(max-width:640px) 50vw, 400px"
          className="object-contain"
        />
      ) : (
        <span className="text-sm text-ink-muted">Missing image</span>
      )}
    </div>
  );
}
function Upload() {
  const [urls, set] = useState<string[]>([]);
  useEffect(
    () => () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    },
    [urls],
  );
  return (
    <>
      <label className="block font-medium">
        Poster images
        <input
          className={fileInputClass + " mt-2 block w-full min-w-0"}
          type="file"
          name="promo_image"
          accept="image/jpeg,image/png,image/webp,image/avif"
          multiple
          required
          onChange={(e) =>
            set(
              Array.from(e.target.files ?? [])
                .slice(0, 10)
                .map((f) => URL.createObjectURL(f)),
            )
          }
        />
      </label>
      <p className="text-xs leading-relaxed text-ink-muted">
        Select up to 10 images, 10 MB each and 49 MB total. All selected posters
        share the same link and visibility. The last selected appears first.
      </p>
      <div className="grid grid-cols-3 gap-2">
        {urls.map((url) => (
          <Art key={url} src={url} />
        ))}
      </div>
    </>
  );
}
export function PromoManager({
  posters,
  fallback,
}: {
  posters: PromoPoster[];
  fallback: string | null;
}) {
  const active = posters.filter((p) => p.is_active && p.imageUrl);
  const inactive = posters.filter((p) => !p.is_active || !p.imageUrl);
  const [mode, setMode] = useState<"new" | "edit" | "preview">();
  const [selected, select] = useState<PromoPoster>();
  const [index, show] = useState(0);
  const [enabled, toggle] = useState(true);
  const [open, setOpen] = useState(false);
  const [deleting, confirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const slides = active.length
    ? active.map((p) => p.imageUrl)
    : fallback
      ? [fallback]
      : [];
  function start(next: typeof mode, poster?: PromoPoster) {
    select(poster);
    show(0);
    setMode(next);
    toggle(poster?.is_active ?? true);
    confirm(false);
    setError("");
    setNotice("");
    setOpen(true);
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const data = new FormData(e.currentTarget);
    const link = String(data.get("link_url") ?? "").trim();
    if (!deleting && link && !isSafeHttpsUrlForRender(link)) {
      setError("Use an HTTPS link or leave the link blank.");
      return;
    }
    if (mode === "new") {
      const files = data
        .getAll("promo_image")
        .filter((f): f is File => f instanceof File);
      const problems = promoPosterSelectionErrors(files);
      if (problems.length) {
        setError(problems.join(" "));
        return;
      }
      if (files.reduce((sum, f) => sum + f.size, 0) > 49 * 1024 * 1024) {
        setError("Choose a smaller batch of up to 49 MB.");
        return;
      }
    }
    setBusy(true);
    setError("");
    try {
      if (deleting) await deletePromoPoster(data);
      else if (selected) await updatePromoPoster(data);
      else {
        const result = await createPromoPosterFromForm(data);
        if (!result.ok) {
          setError(result.error);
          return;
        }
      }
      setNotice(deleting ? "Poster deleted." : "Changes saved.");
      setOpen(false);
    } catch (err) {
      unstable_rethrow(err);
      setError("Could not save changes. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <header className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">Promo</h1>
        <AdminButton variant="primary" onClick={() => start("new")}>
          + Add posters
        </AdminButton>
      </header>
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-4">
        <div className="min-w-0 flex-1 basis-52">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-semibold">Homepage popup</h2>
            <AdminBadge variant={slides.length ? "success" : "neutral"}>
              {slides.length ? "Enabled" : "Off"}
            </AdminBadge>
          </div>
          <p className="mt-2 text-sm text-ink-muted">
            After closing, visitors won’t see it for two hours unless the active
            posters change.
          </p>
        </div>
        {slides.length > 0 && (
          <AdminButton variant="secondary" onClick={() => start("preview")}>
            Preview
          </AdminButton>
        )}
      </section>
      {fallback && (
        <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
          {active.length
            ? "An older poster will appear if you hide all active posters."
            : "An older poster is still displayed on the homepage."}
        </p>
      )}
      {notice && (
        <p role="status" className="text-sm text-emerald-800">
          {notice}
        </p>
      )}
      {[active, inactive].map((rows, i) =>
        i && !rows.length ? null : (
          <section key={i}>
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="font-semibold">
                {i ? "Not shown" : "Active posters"} · {rows.length}
              </h2>
              <span className="text-xs text-ink-muted">Newest first</span>
            </div>
            {!rows.length && (
              <p className="rounded-xl border border-border bg-surface p-4 text-sm text-ink-muted">
                No active posters. Add an image or enable a saved poster.
              </p>
            )}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {rows.map((p, n) => (
                <button
                  type="button"
                  className="admin-focus-ring min-w-0 rounded-2xl border border-border bg-surface p-2 text-left hover:border-admin-accent"
                  key={p.id}
                  onClick={() => start("edit", p)}
                  aria-label={`Edit ${i ? "inactive" : "active"} poster ${n + 1}`}
                >
                  <Art src={p.imageUrl} />
                  <div className="flex items-center justify-between gap-1 px-1 pt-2 text-sm font-semibold">
                    <span>
                      {!p.imageUrl
                        ? "No image"
                        : i
                          ? "Hidden"
                          : n === 0
                            ? "Shown first"
                            : "Slide " + (n + 1)}
                    </span>
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      aria-hidden
                    >
                      <path d="M4 20l5-1L21 7l-4-4L5 15zM14 6l4 4" />
                    </svg>
                  </div>
                  <p className="truncate px-1 py-1 text-xs text-ink-muted">
                    {isSafeHttpsUrlForRender(p.link_url)
                      ? new URL(p.link_url!).hostname
                      : "No link"}
                  </p>
                </button>
              ))}
            </div>
          </section>
        ),
      )}
      <AdminSheet
        title={
          mode === "preview"
            ? "Poster preview"
            : deleting
              ? "Delete poster?"
              : selected
                ? "Edit poster"
                : "Add posters"
        }
        open={open}
        onClose={() => {
          if (!busy) setOpen(false);
        }}
        onExitComplete={() => setMode(undefined)}
        footer={
          mode === "preview" ? (
            slides.length > 1 ? (
              <div className="flex w-full items-center justify-between">
                <AdminButton
                  variant="secondary"
                  onClick={() =>
                    show((index + slides.length - 1) % slides.length)
                  }
                >
                  Previous
                </AdminButton>
                <span>
                  {index + 1} / {slides.length}
                </span>
                <AdminButton
                  variant="secondary"
                  onClick={() => show((index + 1) % slides.length)}
                >
                  Next
                </AdminButton>
              </div>
            ) : null
          ) : (
            <>
              <AdminButton
                disabled={busy}
                variant="secondary"
                onClick={() => (deleting ? confirm(false) : setOpen(false))}
              >
                Cancel
              </AdminButton>
              <AdminButton
                type="submit"
                form="promo-editor"
                variant={deleting ? "danger" : "primary"}
                pending={busy}
              >
                {deleting
                  ? "Delete"
                  : busy && !selected
                    ? "Uploading…"
                    : "Save"}
              </AdminButton>
            </>
          )
        }
      >
        {mode === "preview" ? (
          <Art src={slides[index]} />
        ) : (
          mode && (
            <form
              id="promo-editor"
              className="space-y-4 text-sm"
              onSubmit={submit}
            >
              {selected && (
                <input type="hidden" name="id" value={selected.id} />
              )}
              <fieldset
                hidden={deleting}
                disabled={busy || deleting}
                className="min-w-0 space-y-4"
              >
                {selected ? (
                  <div className="mx-auto max-w-56">
                    <Art src={selected.imageUrl} />
                  </div>
                ) : (
                  <Upload />
                )}
                <div className="flex items-center justify-between rounded-xl border border-border bg-surface px-3 py-1 font-medium">
                  Show on homepage
                  <AdminToggle
                    label="Show on homepage"
                    checked={enabled}
                    onChange={toggle}
                  />
                  {enabled && (
                    <input type="hidden" name="is_active" value="on" />
                  )}
                </div>
                <label className="block font-medium">
                  Optional link
                  <input
                    className={inputClass + " mt-1"}
                    type="url"
                    name="link_url"
                    placeholder="https://"
                    defaultValue={selected?.link_url ?? ""}
                  />
                </label>
                <p className="text-xs text-ink-muted">
                  Tapping the poster opens this link in a new tab.
                </p>
                {selected && (
                  <AdminButton
                    variant="dangerSoft"
                    onClick={() => {
                      confirm(true);
                      setError("");
                    }}
                  >
                    Delete poster
                  </AdminButton>
                )}
              </fieldset>
              {deleting && (
                <p>
                  This permanently removes the poster and its image. You can
                  hide it instead by switching off Show on homepage.
                </p>
              )}
              {error && (
                <p role="alert" className="break-words text-red-800">
                  {error}
                </p>
              )}
            </form>
          )
        )}
      </AdminSheet>
    </div>
  );
}
