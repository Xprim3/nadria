import { deletePromoPoster, updatePromoPoster } from "@/app/admin/actions";
import { AddPromoPosterForm } from "./AddPromoPosterForm";
import Image from "@/components/AppImage";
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
  adminFormActions,
  adminFormGrid,
} from "@/components/admin/ui";
import { getPromoPosters } from "@/lib/admin/data";

export const metadata = { title: "Promo modal" };
export const dynamic = "force-dynamic";

export default async function AdminPromoPage() {
  const posters = await getPromoPosters();

  return (
    <div className="space-y-8">
      <AdminPageHeader
        title="Promo modal"
        description="Upload posters for the homepage popup. Several can be active at once. Visitors see every active poster, newest first. Closing the popup hides it for 2 hours until the set of active posters changes."
      />

      <AdminSection
        title="Add posters"
        description="Saving adds one poster per image, with the same link and active setting."
      >
        <AddPromoPosterForm />
      </AdminSection>

      <AdminSection
        title="Saved posters"
        description="Newest first. Each poster has its own active switch."
      >
        {posters.length === 0 ? (
          <AdminEmptyState
            title="No posters yet"
            description="Add a poster to show it in the homepage popup."
          />
        ) : (
          <AdminInsetDividers>
            {posters.map((poster) => (
              <AdminExpandableRow
                key={poster.id}
                summary={
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-control bg-surface-muted">
                      {poster.imageUrl ? (
                        <Image
                          src={poster.imageUrl}
                          alt=""
                          width={48}
                          height={48}
                          className="h-full w-full object-cover"
                        />
                      ) : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-admin-body font-medium text-ink">
                        {poster.link_url || "No link set"}
                      </p>
                      {poster.is_active ? (
                        <AdminBadge variant="success">Active</AdminBadge>
                      ) : (
                        <AdminBadge variant="neutral">Hidden</AdminBadge>
                      )}
                    </div>
                  </div>
                }
              >
                <form action={updatePromoPoster} className="space-y-4">
                  <input type="hidden" name="id" value={poster.id} />
                  {poster.imageUrl ? (
                    <div className="relative aspect-video max-w-xs overflow-hidden rounded-control bg-surface-muted">
                      <Image
                        src={poster.imageUrl}
                        alt="Promo poster"
                        width={320}
                        height={180}
                        className="h-auto w-full object-contain"
                      />
                    </div>
                  ) : null}
                  <div className={adminFormGrid}>
                    <AdminField label="Link URL" id={`promo-link-${poster.id}`}>
                      <AdminInput
                        id={`promo-link-${poster.id}`}
                        name="link_url"
                        type="url"
                        placeholder="https://example.com"
                        defaultValue={poster.link_url ?? ""}
                      />
                    </AdminField>
                    <AdminCheckbox
                      name="is_active"
                      label="Active"
                      defaultChecked={poster.is_active}
                    />
                  </div>
                  <div className={adminFormActions}>
                    <AdminSubmitButton variant="secondary">Save</AdminSubmitButton>
                    <AdminSubmitButton variant="danger" formAction={deletePromoPoster}>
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