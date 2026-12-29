import {
  createReview,
  deleteReview,
  updateGoogleReviewSettings,
  updateReview,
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
import { getGoogleReviewAdminSettings, getReviews } from "@/lib/admin/data";

export const metadata = { title: "Reviews" };
export const dynamic = "force-dynamic";

export default async function AdminReviewsPage() {
  const [reviews, googleSettings] = await Promise.all([
    getReviews(),
    getGoogleReviewAdminSettings(),
  ]);

  return (
    <div className="space-y-8">
      <AdminPageHeader
        title="Reviews"
        description="Add, edit, sort, and hide client reviews shown on the homepage."
      />

      <AdminSection
        title="Google rating summary"
        description="Numbers and links for the Google badge and buttons on the public Reviews section."
      >
        <form action={updateGoogleReviewSettings} className="space-y-4">
          <div className={adminFormGrid}>
            <AdminField
              label="Average rating on Google"
              hint="Shown on the homepage badge (0 to 5, e.g. 4.8)."
              id="google-rating"
            >
              <AdminInput
                id="google-rating"
                name="google_rating"
                inputMode="decimal"
                required
                defaultValue={googleSettings.google_rating}
              />
            </AdminField>
            <AdminField
              label="Total Google review count"
              hint="Whole number, e.g. 376."
              id="google-count"
            >
              <AdminInput
                id="google-count"
                name="google_review_count"
                inputMode="numeric"
                required
                defaultValue={googleSettings.google_review_count}
              />
            </AdminField>
            <div className="md:col-span-2">
              <AdminField
                label="Google listing URL"
                hint="Read reviews link. Leave empty to use the restaurant Maps URL from Settings, then the site default."
                id="google-listing"
              >
                <AdminInput
                  id="google-listing"
                  name="google_listing_url"
                  type="url"
                  defaultValue={googleSettings.google_listing_url}
                  placeholder={googleSettings.summary.listingUrl}
                />
              </AdminField>
            </div>
            <div className="md:col-span-2">
              <AdminField
                label="Google write-a-review URL"
                hint="Optional. Falls back to the listing URL when empty."
                id="google-write"
              >
                <AdminInput
                  id="google-write"
                  name="google_write_review_url"
                  type="url"
                  defaultValue={googleSettings.google_write_review_url}
                  placeholder={googleSettings.summary.writeReviewUrl}
                />
              </AdminField>
            </div>
          </div>
          <AdminSubmitButton>Save Google summary</AdminSubmitButton>
        </form>
      </AdminSection>

      <AdminSection title="Add review">
        <form action={createReview} className="space-y-4">
          <AdminField label="Review text" id="new-review-quote">
            <AdminTextarea
              id="new-review-quote"
              name="quote"
              rows={4}
              required
              placeholder="The pizza was excellent and service was warm..."
            />
          </AdminField>
          <div className={adminFormGrid}>
            <AdminField label="Guest name" id="new-review-name">
              <AdminInput
                id="new-review-name"
                name="name"
                required
                placeholder="Michael S."
              />
            </AdminField>
            <AdminField label="Detail" id="new-review-detail">
              <AdminInput
                id="new-review-detail"
                name="detail"
                placeholder="Dinner guest"
              />
            </AdminField>
            <AdminField label="Order" id="new-review-order">
              <AdminInput
                id="new-review-order"
                name="sort_order"
                type="number"
                defaultValue={reviews.length + 1}
              />
            </AdminField>
            <AdminCheckbox name="is_active" label="Active" defaultChecked />
          </div>
          <AdminSubmitButton>Add</AdminSubmitButton>
        </form>
      </AdminSection>

      <AdminSection title="Current reviews">
        {reviews.length === 0 ? (
          <AdminEmptyState
            title="No reviews yet"
            description="Add your first guest review to show social proof on the homepage."
          />
        ) : (
          <AdminInsetDividers>
            {reviews.map((review) => (
              <AdminExpandableRow
                key={review.id}
                summary={
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="min-w-0">
                      <p className="line-clamp-2 text-admin-body font-medium text-ink">
                        {review.quote}
                      </p>
                      <p className="mt-1 text-admin-body text-ink-muted">
                        {review.name}
                        {review.detail ? ` · ${review.detail}` : ""}
                      </p>
                    </div>
                    {!review.is_active ? (
                      <AdminBadge variant="neutral">Hidden</AdminBadge>
                    ) : null}
                  </div>
                }
              >
                <form action={updateReview} className="space-y-4">
                  <input type="hidden" name="id" value={review.id} />
                  <AdminField label="Review text" id={`quote-${review.id}`}>
                    <AdminTextarea
                      id={`quote-${review.id}`}
                      name="quote"
                      rows={4}
                      required
                      defaultValue={review.quote}
                    />
                  </AdminField>
                  <div className={adminFormGrid}>
                    <AdminField label="Guest name" id={`name-${review.id}`}>
                      <AdminInput
                        id={`name-${review.id}`}
                        name="name"
                        required
                        defaultValue={review.name}
                      />
                    </AdminField>
                    <AdminField label="Detail" id={`detail-${review.id}`}>
                      <AdminInput
                        id={`detail-${review.id}`}
                        name="detail"
                        defaultValue={review.detail ?? ""}
                      />
                    </AdminField>
                    <AdminField label="Order" id={`order-${review.id}`}>
                      <AdminInput
                        id={`order-${review.id}`}
                        name="sort_order"
                        type="number"
                        defaultValue={review.sort_order}
                      />
                    </AdminField>
                    <AdminCheckbox
                      name="is_active"
                      label="Active"
                      defaultChecked={review.is_active}
                    />
                  </div>
                  <div className={adminFormActions}>
                    <AdminSubmitButton variant="secondary">Save</AdminSubmitButton>
                    <AdminSubmitButton variant="danger" formAction={deleteReview}>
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