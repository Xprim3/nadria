import Image from "@/components/AppImage";
import {
  createGalleryImage,
  deleteGalleryImage,
  updateGalleryImage,
} from "@/app/admin/actions";
import {
  AdminEmptyState,
  AdminExpandableRow,
  AdminField,
  AdminInput,
  AdminInsetDividers,
  AdminPageHeader,
  AdminSection,
  AdminSubmitButton,
  adminFormActions,
  adminFormGrid,
  fileInputClass,
} from "@/components/admin/ui";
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

      <AdminSection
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
                    <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-control bg-surface-muted">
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
                      <p className="font-semibold text-ink">Box {slot}</p>
                      <p className="truncate text-admin-body text-ink-muted">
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
                    <div className="relative aspect-4/3 max-w-xs overflow-hidden rounded-control bg-surface-muted">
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
                    <AdminField label={`Box ${slot} image`} id={`static-${slot}-image`}>
                      <AdminInput
                        id={`static-${slot}-image`}
                        name="image"
                        type="file"
                        accept="image/*"
                        required={!image}
                        className={fileInputClass}
                      />
                    </AdminField>
                    <AdminField label="Caption" id={`static-${slot}-caption`}>
                      <AdminInput
                        id={`static-${slot}-caption`}
                        name="caption"
                        defaultValue={image?.caption ?? ""}
                        placeholder="Pizza, pasta, ambience..."
                      />
                    </AdminField>
                  </div>
                  <AdminSubmitButton>
                    {image ? "Replace image" : "Upload image"}
                  </AdminSubmitButton>
                </form>
              </AdminExpandableRow>
            );
          })}
        </AdminInsetDividers>
      </AdminSection>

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
    <AdminSection title={title} description={description}>
      <form
        action={createGalleryImage}
        className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_7rem_auto] lg:items-end"
      >
        <input type="hidden" name="gallery_area" value={area} />
        <AdminField label={uploadLabel} id={`${area}-upload`}>
          <AdminInput
            id={`${area}-upload`}
            name="image"
            type="file"
            accept="image/*"
            multiple
            required
            className={fileInputClass}
          />
        </AdminField>
        <AdminField label="Caption" id={`${area}-caption`}>
          <AdminInput
            id={`${area}-caption`}
            name="caption"
            placeholder="Optional caption for all selected images"
          />
        </AdminField>
        <AdminField label="Order" id={`${area}-order`}>
          <AdminInput
            id={`${area}-order`}
            name="sort_order"
            type="number"
            defaultValue={images.length + 1}
          />
        </AdminField>
        <AdminSubmitButton>Upload</AdminSubmitButton>
      </form>

      {images.length === 0 ? (
        <AdminEmptyState title={emptyTitle} description={emptyDescription} />
      ) : (
        <AdminInsetDividers>
          {images.map((image) => (
            <GalleryImageRow key={image.id} image={image} />
          ))}
        </AdminInsetDividers>
      )}
    </AdminSection>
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
          <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-control bg-surface-muted">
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
            <p className="truncate text-admin-body font-medium text-ink">
              {image.caption || "No caption"}
            </p>
            <p className="text-admin-caption text-ink-muted">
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
          <div className="relative aspect-4/3 max-w-sm overflow-hidden rounded-control bg-surface-muted">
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
          <AdminField label="Caption" id={`caption-${image.id}`}>
            <AdminInput
              id={`caption-${image.id}`}
              name="caption"
              defaultValue={image.caption ?? ""}
            />
          </AdminField>
          <AdminField label="Order" id={`order-${image.id}`}>
            <AdminInput
              id={`order-${image.id}`}
              name="sort_order"
              type="number"
              defaultValue={image.sort_order}
            />
          </AdminField>
          <AdminField label="Replace image" id={`replace-${image.id}`}>
            <AdminInput
              id={`replace-${image.id}`}
              name="image"
              type="file"
              accept="image/*"
              className={fileInputClass}
            />
          </AdminField>
        </div>
        <div className={adminFormActions}>
          <AdminSubmitButton variant="secondary">Save</AdminSubmitButton>
          <AdminSubmitButton variant="danger" formAction={deleteGalleryImage}>
            Delete
          </AdminSubmitButton>
        </div>
      </form>
    </AdminExpandableRow>
  );
}