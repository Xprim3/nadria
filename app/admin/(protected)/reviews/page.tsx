import {
  createReview,
  deleteReview,
  updateReview,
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
  textareaClass,
} from "@/components/admin/AdminUi";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { getReviews } from "@/lib/admin/data";

export const metadata = { title: "Reviews" };
export const dynamic = "force-dynamic";

export default async function AdminReviewsPage() {
  const reviews = await getReviews();

  return (
    <div className="space-y-8">
      <AdminPageHeader
        title="Reviews"
        description="Add, edit, sort, and hide client reviews shown on the homepage."
      />

      <AdminPanel title="Add review">
        <form action={createReview} className="space-y-4">
          <Field label="Review text">
            <textarea
              className={textareaClass}
              name="quote"
              rows={4}
              required
              placeholder="The pizza was excellent and service was warm..."
            />
          </Field>
          <div className={adminFormGrid}>
            <Field label="Guest name">
              <input className={inputClass} name="name" required placeholder="Michael S." />
            </Field>
            <Field label="Detail">
              <input className={inputClass} name="detail" placeholder="Dinner guest" />
            </Field>
            <Field label="Order">
              <input
                className={inputClass}
                name="sort_order"
                type="number"
                defaultValue={reviews.length + 1}
              />
            </Field>
            <label className="flex min-h-[44px] items-center gap-2 text-sm text-[#57534e]">
              <input name="is_active" type="checkbox" defaultChecked />
              Active
            </label>
          </div>
          <SubmitButton>Add</SubmitButton>
        </form>
      </AdminPanel>

      <AdminPanel title="Current reviews">
        {reviews.length === 0 ? (
          <EmptyState
            title="No reviews yet"
            description="Add your first guest review to show social proof on the homepage."
          />
        ) : (
          <AdminInsetDividers>
            {reviews.map((review) => (
              <AdminExpandableRow
                key={review.id}
                summary={
                  <div>
                    <p className="line-clamp-2 text-sm font-medium text-[#1c1917]">
                      {review.quote}
                    </p>
                    <p className="mt-1 text-sm text-[#57534e]">
                      {review.name}
                      {review.detail ? ` · ${review.detail}` : ""}
                      {!review.is_active ? " · Hidden" : ""}
                    </p>
                  </div>
                }
              >
                <form action={updateReview} className="space-y-4">
                  <input type="hidden" name="id" value={review.id} />
                  <Field label="Review text">
                    <textarea
                      className={textareaClass}
                      name="quote"
                      rows={4}
                      required
                      defaultValue={review.quote}
                    />
                  </Field>
                  <div className={adminFormGrid}>
                    <Field label="Guest name">
                      <input
                        className={inputClass}
                        name="name"
                        required
                        defaultValue={review.name}
                      />
                    </Field>
                    <Field label="Detail">
                      <input
                        className={inputClass}
                        name="detail"
                        defaultValue={review.detail ?? ""}
                      />
                    </Field>
                    <Field label="Order">
                      <input
                        className={inputClass}
                        name="sort_order"
                        type="number"
                        defaultValue={review.sort_order}
                      />
                    </Field>
                    <label className="flex min-h-[44px] items-center gap-2 text-sm text-[#57534e]">
                      <input
                        name="is_active"
                        type="checkbox"
                        defaultChecked={review.is_active}
                      />
                      Active
                    </label>
                  </div>
                  <div className={adminFormActions}>
                    <SubmitButton variant="secondary">Save</SubmitButton>
                    <SubmitButton variant="danger" formAction={deleteReview}>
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