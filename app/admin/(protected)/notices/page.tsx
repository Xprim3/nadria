import Image from "@/components/AppImage";
import {
  createNotice,
  deleteNotice,
  updateNotice,
} from "@/app/admin/actions";
import {
  AdminBadge,
  AdminCheckbox,
  AdminExpandableRow,
  AdminField,
  AdminInput,
  AdminInsetDividers,
  AdminPageHeader,
  AdminSection,
  AdminSelect,
  EmptyState,
  adminFormActions,
  adminFormGrid,
  fileInputClass,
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

      <AdminSection title="Add notice">
        <form action={createNotice} className="space-y-4">
          <div className={adminFormGrid}>
            <AdminField label="Title" id="new-notice-title">
              <AdminInput
                id="new-notice-title"
                name="title"
                required
                placeholder="Holiday opening hours"
              />
            </AdminField>
            <AdminField label="Start date" id="new-notice-start">
              <AdminInput id="new-notice-start" name="starts_on" type="date" />
            </AdminField>
            <AdminField label="End date" id="new-notice-end">
              <AdminInput id="new-notice-end" name="ends_on" type="date" />
            </AdminField>
            <AdminField label="Image" id="new-notice-image">
              <AdminInput
                id="new-notice-image"
                name="image"
                type="file"
                accept="image/*"
                className={fileInputClass}
              />
            </AdminField>
            <AdminField label="Placement" id="new-notice-kind">
              <AdminSelect name="kind" id="new-notice-kind" defaultValue="strip">
                {NOTICE_KIND_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </AdminSelect>
            </AdminField>
            <AdminCheckbox name="is_active" label="Active" defaultChecked />
          </div>
          <AdminField label="Message">
            <NoticeRichTextEditor name="body" />
          </AdminField>
          <SubmitButton>Add</SubmitButton>
        </form>
      </AdminSection>

      <AdminSection title="Current notices">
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
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-ink">{notice.title}</p>
                      <p className="text-admin-body text-ink-muted">
                        {notice.kind}
                      </p>
                    </div>
                    {notice.is_active ? (
                      <AdminBadge variant="success">Active</AdminBadge>
                    ) : (
                      <AdminBadge variant="neutral">Hidden</AdminBadge>
                    )}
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
                    <div className="relative aspect-video max-w-md overflow-hidden rounded-control bg-surface-muted">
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
                    <AdminField label="Title" id={`title-${notice.id}`}>
                      <AdminInput
                        id={`title-${notice.id}`}
                        name="title"
                        required
                        defaultValue={notice.title}
                      />
                    </AdminField>
                    <AdminField label="Start date" id={`start-${notice.id}`}>
                      <AdminInput
                        id={`start-${notice.id}`}
                        name="starts_on"
                        type="date"
                        defaultValue={notice.starts_on ?? ""}
                      />
                    </AdminField>
                    <AdminField label="End date" id={`end-${notice.id}`}>
                      <AdminInput
                        id={`end-${notice.id}`}
                        name="ends_on"
                        type="date"
                        defaultValue={notice.ends_on ?? ""}
                      />
                    </AdminField>
                    <AdminField label="Replace image" id={`image-${notice.id}`}>
                      <AdminInput
                        id={`image-${notice.id}`}
                        name="image"
                        type="file"
                        accept="image/*"
                        className={fileInputClass}
                      />
                    </AdminField>
                    <AdminField label="Placement" id={`kind-${notice.id}`}>
                      <AdminSelect
                        id={`kind-${notice.id}`}
                        name="kind"
                        defaultValue={notice.kind}
                      >
                        {NOTICE_KIND_OPTIONS.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </AdminSelect>
                    </AdminField>
                    <AdminCheckbox
                      name="is_active"
                      label="Active"
                      defaultChecked={notice.is_active}
                    />
                  </div>
                  <AdminField label="Message">
                    <NoticeRichTextEditor name="body" defaultValue={notice.body} />
                  </AdminField>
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
      </AdminSection>
    </div>
  );
}