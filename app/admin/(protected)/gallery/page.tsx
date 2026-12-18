import Image from "@/components/AppImage";
import {
  createGalleryImage,
  deleteGalleryImage,
  updateGalleryImage,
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
} from "@/components/admin/AdminUi";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { getGalleryImages } from "@/lib/admin/data";

export const metadata = { title: "Gallery" };
export const dynamic = "force-dynamic";

export default async function AdminGalleryPage() {
  const images = await getGalleryImages();
  const heroImages = images.filter((image) => image.storage_path.startsWith("hero/"));
  const staticImages = images.filter((image) => image.storage_path.startsWith("static/"));
  const sliderImages = images.filter(
    (image) =>
      !image.storage_path.startsWith("static/") &&
      !image.storage_path.startsWith("hero/"),
  );

  return (
    <div className="space-y-8">
      <AdminPageHeader
        title="Gallery"
        description="Hero slider, four static homepage boxes, and the main gallery slider."
      />

      <GallerySection
        title="Hero slider images"
        description="Wide photos behind the logo on the homepage."
        area="hero"
        images={heroImages}
        uploadLabel="Hero images"
        emptyTitle="No hero images yet"
        emptyDescription="Upload high-quality wide photos for the top homepage slider."
      />

      <AdminPanel
        title="Static gallery boxes (4)"
        description="Four fixed boxes beside the large gallery slider."
      >
        <AdminInsetDividers>
          {[1, 2, 3, 4].map((slot) => {
            const image = staticImages.find((item) => item.sort_order === slot);
            return (
              <AdminExpandableRow
                key={slot}
                summary={
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-stone-200">
                      {image?.imageUrl ? (
                        <Image
                          src={image.imageUrl}
                          alt=""
                          fill
                          className="object-cover"
                          sizes="64px"
                        />
                      ) : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-[#1c1917]">Box {slot}</p>
                      <p className="truncate text-sm text-[#57534e]">
                        {image?.caption || (image ? "Uploaded" : "Empty")}
                      </p>
                    </div>
                  </div>
                }
              >
                <form action={createGalleryImage} className="space-y-4">
                  <input type="hidden" name="gallery_area" value="static" />
                  <input type="hidden" name="static_slot" value={slot} />
                  {image?.imageUrl ? (
                    <div className="relative aspect-4/3 max-w-xs overflow-hidden rounded-xl bg-stone-200">
                      <Image
                        src={image.imageUrl}
                        alt={image.caption ?? `Static ${slot}`}
                        fill
                        className="object-cover"
                        sizes="320px"
                      />
                    </div>
                  ) : null}
                  <div className={adminFormGrid}>
                    <Field label={`Box ${slot} image`}>
                      <input
                        className={inputClass}
                        name="image"
                        type="file"
                        accept="image/*"
                        required={!image}
                      />
                    </Field>
                    <Field label="Caption">
                      <input
                        className={inputClass}
                        name="caption"
                        defaultValue={image?.caption ?? ""}
                        placeholder="Pizza, pasta, ambience..."
                      />
                    </Field>
                  </div>
                  <SubmitButton>{image ? "Replace image" : "Upload image"}</SubmitButton>
                </form>
              </AdminExpandableRow>
            );
          })}
        </AdminInsetDividers>
      </AdminPanel>

      <GallerySection
        title="Gallery slider images"
        description="Photos that rotate in the homepage gallery section."
        area="slider"
        images={sliderImages}
        uploadLabel="Slider images"
        emptyTitle="No slider images yet"
        emptyDescription="Upload photos for the large rotating gallery."
      />
    </div>
  );
}

function GallerySection({
  title,
  description,
  area,
  images,
  uploadLabel,
  emptyTitle,
  emptyDescription,
}: {
  title: string;
  description: string;
  area: "hero" | "slider";
  images: Awaited<ReturnType<typeof getGalleryImages>>;
  uploadLabel: string;
  emptyTitle: string;
  emptyDescription: string;
}) {
  return (
    <AdminPanel title={title} description={description}>
      <form
        action={createGalleryImage}
        className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_7rem_auto] lg:items-end"
      >
        <input type="hidden" name="gallery_area" value={area} />
        <Field label={uploadLabel}>
          <input
            className={inputClass}
            name="image"
            type="file"
            accept="image/*"
            multiple
            required
          />
        </Field>
        <Field label="Caption">
          <input
            className={inputClass}
            name="caption"
            placeholder="Optional caption for all selected images"
          />
        </Field>
        <Field label="Order">
          <input
            className={inputClass}
            name="sort_order"
            type="number"
            defaultValue={images.length + 1}
          />
        </Field>
        <SubmitButton>Upload</SubmitButton>
      </form>

      {images.length === 0 ? (
        <EmptyState title={emptyTitle} description={emptyDescription} />
      ) : (
        <AdminInsetDividers>
          {images.map((image) => (
            <GalleryImageRow key={image.id} image={image} />
          ))}
        </AdminInsetDividers>
      )}
    </AdminPanel>
  );
}

type AdminGalleryImage = Awaited<ReturnType<typeof getGalleryImages>>[number];

function GalleryImageRow({ image }: { image: AdminGalleryImage }) {
  const kind = image.storage_path.startsWith("hero/")
    ? "Hero"
    : image.storage_path.startsWith("static/")
      ? "Static"
      : "Slider";

  return (
    <AdminExpandableRow
      summary={
        <div className="flex min-w-0 items-center gap-3">
          <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-stone-200">
            {image.imageUrl ? (
              <Image
                src={image.imageUrl}
                alt=""
                fill
                className="object-cover"
                sizes="64px"
              />
            ) : null}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-[#1c1917]">
              {image.caption || "No caption"}
            </p>
            <p className="text-xs text-[#57534e]">
              {kind} · Order <span className="tabular-nums">{image.sort_order}</span>
            </p>
          </div>
        </div>
      }
    >
      <form action={updateGalleryImage} className="space-y-4">
        <input type="hidden" name="id" value={image.id} />
        <input type="hidden" name="current_storage_path" value={image.storage_path} />
        <input type="hidden" name="storage_path" value={image.storage_path} />
        {image.imageUrl ? (
          <div className="relative aspect-4/3 max-w-sm overflow-hidden rounded-xl bg-stone-200">
            <Image
              src={image.imageUrl}
              alt={image.caption ?? "Gallery"}
              fill
              className="object-cover"
              sizes="400px"
            />
          </div>
        ) : null}
        <div className={adminFormGrid}>
          <Field label="Caption">
            <input
              className={inputClass}
              name="caption"
              defaultValue={image.caption ?? ""}
            />
          </Field>
          <Field label="Order">
            <input
              className={inputClass}
              name="sort_order"
              type="number"
              defaultValue={image.sort_order}
            />
          </Field>
          <Field label="Replace image">
            <input className={inputClass} name="image" type="file" accept="image/*" />
          </Field>
        </div>
        <div className={adminFormActions}>
          <SubmitButton variant="secondary">Save</SubmitButton>
          <SubmitButton variant="danger" formAction={deleteGalleryImage}>
            Delete
          </SubmitButton>
        </div>
      </form>
    </AdminExpandableRow>
  );
}