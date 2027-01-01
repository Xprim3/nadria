"use client";
import { useEffect, useState, type FormEvent } from "react";
import {
  createGalleryImage,
  updateGalleryImage,
  deleteGalleryImage,
  saveAboutPhoto,
} from "@/app/admin/actions";
import { aboutPhotos, aboutPhoto, carouselRows } from "@/lib/gallery-layout";
import type { GalleryImage } from "@/lib/admin/data";
import Image from "@/components/AppImage";
import {
  AdminButton,
  AdminFilterTabs,
  AdminBadge,
  inputClass,
  fileInputClass,
} from "./ui";
import { AdminSheet } from "./ui/AdminSheet";

type Photo = { image?: GalleryImage; position?: (typeof aboutPhotos)[number] };
function Thumbnail({ src }: { src?: string | null }) {
  return (
    <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-surface-muted">
      {src && (
        <Image
          src={src}
          alt=""
          fill
          sizes="(max-width:640px) 48vw, 320px"
          className="object-cover"
          unoptimized={src.startsWith("blob:")}
        />
      )}
    </div>
  );
}
function PhotoFields({ editor, order }: { editor: Photo; order: number }) {
  const { image, position } = editor;
  const [files, choose] = useState<{ url: string; name: string }[]>([]);
  useEffect(
    () => () => {
      files.forEach((f) => URL.revokeObjectURL(f.url));
    },
    [files],
  );
  const multiple = !image && !position;
  return (
    <>
      {position && <input type="hidden" name="slot" value={position.slot} />}
      {!files.length && (image || position) && (
        <Thumbnail src={image?.imageUrl || position?.src} />
      )}
      <label className="block font-medium">
        {multiple ? "Choose photos" : "Replace photo"}
        <input
          name="image"
          type="file"
          accept="image/*"
          required={!image || !!position}
          multiple={multiple}
          className={fileInputClass + " mt-2 block w-full min-w-0"}
          onChange={(e) =>
            choose(
              Array.from(e.target.files ?? [], (f) => ({
                url: URL.createObjectURL(f),
                name: f.name,
              })),
            )
          }
        />
      </label>
      {files.length <= 1 ? (
        <>
          {files[0] && <Thumbnail src={files[0].url} />}
          <label className="block font-medium">
            {position ? "Image description (German)" : "Dish caption"}
            <input
              name="caption"
              className={inputClass + " mt-1"}
              defaultValue={image?.caption ?? ""}
              required={!image || !!position}
            />
          </label>
        </>
      ) : (
        files.map((f) => (
          <div
            key={f.url}
            className="grid grid-cols-[72px_minmax(0,1fr)] items-center gap-3"
          >
            <Thumbnail src={f.url} />
            <label className="min-w-0">
              <span className="block truncate">{f.name}</span>
              <input
                name="caption"
                required
                placeholder="Dish caption"
                className={inputClass}
              />
            </label>
          </div>
        ))
      )}
      {!position && (
        <>
          <p className="text-xs leading-relaxed text-ink-muted">
            Each dish needs a unique caption to appear. Match the menu name to
            include its description.
          </p>
          <label className="block font-medium">
            {files.length > 1 ? "Starting position" : "Display order"}
            <input
              type="number"
              required
              name="sort_order"
              className={inputClass + " mt-1"}
              defaultValue={image?.sort_order ?? order}
            />
          </label>
        </>
      )}
    </>
  );
}
export function GalleryManager({ images }: { images: GalleryImage[] }) {
  const [tab, setTab] = useState("gallery");
  const [editor, setEditor] = useState<Photo>();
  const [open, setOpen] = useState(false);
  const [deleting, confirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const rows = carouselRows(images);
  const order = Math.max(0, ...rows.map((r) => r.image.sort_order)) + 1;
  function edit(photo: Photo) {
    setEditor(photo);
    setOpen(true);
    setError("");
    confirm(false);
    setNotice("");
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editor || busy) return;
    const data = new FormData(e.currentTarget);
    if (!deleting && !editor.position) {
      const captions = data
        .getAll("caption")
        .map((v) => String(v).trim().toLowerCase());
      if (new Set(captions).size !== captions.length) {
        setError("Use a different caption for each photo.");
        return;
      }
    }
    setBusy(true);
    setError("");
    try {
      const action = deleting
        ? deleteGalleryImage
        : editor.position
          ? saveAboutPhoto
          : editor.image
            ? updateGalleryImage
            : createGalleryImage;
      await action(data);
      setOpen(false);
      setNotice(deleting ? "Photo removed." : "Photos saved.");
    } catch {
      setError(
        "Could not complete the change. Check the image size and format and try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <header className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">Gallery</h1>
        {tab === "gallery" && (
          <AdminButton variant="primary" onClick={() => edit({})}>
            + Add photos
          </AdminButton>
        )}
      </header>
      <AdminFilterTabs
        activeId={tab}
        onChange={(id) => {
          setTab(id);
          setNotice("");
        }}
        tabs={[
          { id: "gallery", label: "Homepage gallery" },
          { id: "about", label: "About photos" },
        ]}
      />
      {notice && (
        <p role="status" className="text-sm text-emerald-800">
          {notice}
        </p>
      )}
      {tab === "gallery" ? (
        <>
          <p className="text-sm text-ink-muted">
            {rows.some((r) => !r.issue)
              ? rows.filter((r) => !r.issue).length +
                " of " +
                rows.length +
                " photos in the carousel."
              : "The carousel uses default photos."}{" "}
            Select a photo to edit its caption or display order.
          </p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
            {rows.map(({ image, issue }) => (
              <button
                key={image.id}
                onClick={() => edit({ image })}
                className="admin-focus-ring min-w-0 self-start rounded-2xl border border-border bg-surface p-2 text-left hover:border-admin-accent"
                aria-label={
                  "Edit " + (image.caption || "photo " + image.sort_order)
                }
              >
                <Thumbnail src={image.imageUrl} />
                <div className="flex items-center justify-between gap-2 px-1 py-2">
                  <span className="truncate text-sm font-semibold">
                    {image.caption || "Untitled"}
                  </span>
                  <span className="text-xs text-ink-muted">
                    #{image.sort_order}
                  </span>
                </div>
                {issue && <AdminBadge variant="warning">{issue}</AdminBadge>}
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <p className="text-sm text-ink-muted">
            Replace any of the three photos in “Unsere Geschichte”. The layout
            stays the same.
          </p>
          <div className="grid gap-4 sm:grid-cols-3">
            {aboutPhotos.map((position) => {
              const image = aboutPhoto(images, position.slot);
              return (
                <button
                  key={position.slot}
                  onClick={() => edit({ position, image })}
                  className="admin-focus-ring rounded-2xl border border-border bg-surface p-3 text-left hover:border-admin-accent"
                >
                  <Thumbnail src={image?.imageUrl || position.src} />
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-1">
                    <span className="font-semibold">Photo {position.slot}</span>
                    <span className="text-sm font-medium text-admin-accent">
                      Replace
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-ink-muted">
                    {position.width > position.height
                      ? "Landscape · 4:3"
                      : "Portrait · 3:4"}{" "}
                    · {image ? "Custom" : "Default"}
                  </p>
                </button>
              );
            })}
          </div>
        </>
      )}
      <AdminSheet
        title={
          deleting
            ? "Remove photo?"
            : editor?.position
              ? "About photo " + editor.position.slot
              : editor?.image
                ? "Edit photo"
                : "Add photos"
        }
        open={open}
        onExitComplete={() => setEditor(undefined)}
        onClose={() => {
          if (!busy) setOpen(false);
        }}
        footer={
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
              form="gallery-editor"
              variant={deleting ? "danger" : "primary"}
              pending={busy}
            >
              {deleting ? "Remove" : "Save"}
            </AdminButton>
          </>
        }
      >
        {editor && (
          <form
            id="gallery-editor"
            onSubmit={submit}
            className="space-y-4 text-sm"
          >
            {editor.image && (
              <input name="id" type="hidden" value={editor.image.id} />
            )}
            <fieldset
              hidden={deleting}
              disabled={busy || deleting}
              className="min-w-0 space-y-4"
            >
              <PhotoFields editor={editor} order={order} />
              {editor.image && !editor.position && (
                <AdminButton variant="dangerSoft" onClick={() => confirm(true)}>
                  Remove photo
                </AdminButton>
              )}
            </fieldset>
            {deleting && (
              <p>
                Delete this photo from the gallery and storage? This cannot be
                undone.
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
