import Image from "@/components/AppImage";
import {
  createNotice,
  deleteNotice,
  updateNotice,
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
import { NoticeRichTextEditor } from "@/components/admin/NoticeRichTextEditor";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { getNotices } from "@/lib/admin/data";
import { NOTICE_KIND_OPTIONS } from "@/lib/notice";

export const metadata = { title: "Notices" };
export const dynamic = "force-dynamic";

export default async function AdminNoticesPage() {
  const notices = await getNotices();

  return (
    <div className="space-y-8">
      <AdminPageHeader
        title="Notices"
        description="Show important messages on the public site, such as holiday closures or changed opening hours."
      />

      <AdminPanel title="Add notice">
        <form action={createNotice} className="space-y-4">
          <div className={adminFormGrid}>
            <Field label="Title">
              <input
                className={inputClass}
                name="title"
                required
                placeholder="Holiday opening hours"
              />
            </Field>
            <Field label="Start date">
              <input className={inputClass} name="starts_on" type="date" />
            </Field>
            <Field label="End date">
              <input className={inputClass} name="ends_on" type="date" />
            </Field>
            <Field label="Image">
              <input className={inputClass} name="image" type="file" accept="image/*" />
            </Field>
            <Field label="Placement">
              <select className={inputClass} name="kind" defaultValue="strip">
                {NOTICE_KIND_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </Field>
            <label className="flex min-h-[44px] items-center gap-2 text-sm text-[#57534e]">
              <input name="is_active" type="checkbox" defaultChecked />
              Active
            </label>
          </div>
          <Field label="Message">
            <NoticeRichTextEditor name="body" />
          </Field>
          <SubmitButton>Add</SubmitButton>
        </form>
      </AdminPanel>

      <AdminPanel title="Current notices">
        {notices.length === 0 ? (
          <EmptyState
            title="No notices yet"
            description="Use notices for temporary changes customers need to see quickly."
          />
        ) : (
          <AdminInsetDividers>
            {notices.map((notice) => (
              <AdminExpandableRow
                key={notice.id}
                summary={
                  <div>
                    <p className="font-semibold text-[#1c1917]">{notice.title}</p>
                    <p className="text-sm text-[#57534e]">
                      {notice.kind}
                      {!notice.is_active ? " · Hidden" : ""}
                    </p>
                  </div>
                }
              >
                <form action={updateNotice} className="space-y-4">
                  <input type="hidden" name="id" value={notice.id} />
                  <input
                    type="hidden"
                    name="current_image_path"
                    value={notice.image_path ?? ""}
                  />
                  <input type="hidden" name="image_path" value={notice.image_path ?? ""} />
                  {notice.imageUrl ? (
                    <div className="relative aspect-video max-w-md overflow-hidden rounded-xl bg-stone-200">
                      <Image
                        src={notice.imageUrl}
                        alt={notice.title}
                        fill
                        className="object-cover"
                        sizes="400px"
                      />
                    </div>
                  ) : null}
                  <div className={adminFormGrid}>
                    <Field label="Title">
                      <input
                        className={inputClass}
                        name="title"
                        required
                        defaultValue={notice.title}
                      />
                    </Field>
                    <Field label="Start date">
                      <input
                        className={inputClass}
                        name="starts_on"
                        type="date"
                        defaultValue={notice.starts_on ?? ""}
                      />
                    </Field>
                    <Field label="End date">
                      <input
                        className={inputClass}
                        name="ends_on"
                        type="date"
                        defaultValue={notice.ends_on ?? ""}
                      />
                    </Field>
                    <Field label="Replace image">
                      <input className={inputClass} name="image" type="file" accept="image/*" />
                    </Field>
                    <Field label="Placement">
                      <select
                        className={inputClass}
                        name="kind"
                        defaultValue={notice.kind}
                      >
                        {NOTICE_KIND_OPTIONS.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <label className="flex min-h-[44px] items-center gap-2 text-sm text-[#57534e]">
                      <input
                        name="is_active"
                        type="checkbox"
                        defaultChecked={notice.is_active}
                      />
                      Active
                    </label>
                  </div>
                  <Field label="Message">
                    <NoticeRichTextEditor name="body" defaultValue={notice.body} />
                  </Field>
                  <div className={adminFormActions}>
                    <SubmitButton variant="secondary">Save</SubmitButton>
                    <SubmitButton variant="danger" formAction={deleteNotice}>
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