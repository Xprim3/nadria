import { deletePromoPoster, updatePromoPoster } from "@/app/admin/actions";
import { AddPromoPosterForm } from "./AddPromoPosterForm";
import Image from "@/components/AppImage";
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

      <AdminPanel
        title="Add posters"
        description="Saving adds one poster per image, with the same link and active setting."
      >
        <AddPromoPosterForm />
      </AdminPanel>

      <AdminPanel
        title="Saved posters"
        description="Newest first. Each poster has its own active switch."
      >
        {posters.length === 0 ? (
          <EmptyState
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
                    <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-stone-200">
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
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[#1c1917]">
                        {poster.link_url || "No link set"}
                      </p>
                      <p className="text-xs text-[#57534e]">
                        {poster.is_active ? "Active" : "Hidden"}
                      </p>
                    </div>
                  </div>
                }
              >
                <form action={updatePromoPoster} className="space-y-4">
                  <input type="hidden" name="id" value={poster.id} />
                  {poster.imageUrl ? (
                    <div className="relative aspect-video max-w-xs overflow-hidden rounded-xl bg-stone-200">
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
                    <Field label="Link URL">
                      <input
                        className={inputClass}
                        name="link_url"
                        type="url"
                        placeholder="https://example.com"
                        defaultValue={poster.link_url ?? ""}
                      />
                    </Field>
                    <label className="flex min-h-[44px] items-center gap-2 text-sm text-[#57534e]">
                      <input
                        name="is_active"
                        type="checkbox"
                        defaultChecked={poster.is_active}
                      />
                      Active
                    </label>
                  </div>
                  <div className={adminFormActions}>
                    <SubmitButton variant="secondary">Save</SubmitButton>
                    <SubmitButton variant="danger" formAction={deletePromoPoster}>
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