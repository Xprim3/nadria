import { copyOpeningHoursToWeek, updateOpeningHour } from "@/app/admin/actions";
import {
  AdminExpandableRow,
  AdminInsetDividers,
  AdminNoteBlock,
  AdminPageHeader,
  AdminSection,
  AdminCheckbox,
  AdminField,
  AdminInput,
  AdminSelect,
  adminFormActions,
  adminFormGrid,
} from "@/components/admin/AdminUi";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { getOpeningHours } from "@/lib/admin/data";
import { weekdayLabel } from "@/lib/format";

export const metadata = { title: "Hours" };
export const dynamic = "force-dynamic";

type OpeningHourRow = Awaited<ReturnType<typeof getOpeningHours>>["hours"][number];

function formatTimeSlice(value: string | null | undefined) {
  return value?.slice(0, 5) ?? "?";
}

function formatOpeningHoursDaySummary(row: OpeningHourRow | undefined, closed: boolean) {
  if (closed) return "Closed";
  const first = `${formatTimeSlice(row?.open_time)} - ${formatTimeSlice(row?.close_time)}`;
  if (row?.second_open_time && row?.second_close_time) {
    return `${first}, ${formatTimeSlice(row.second_open_time)} - ${formatTimeSlice(row.second_close_time)}`;
  }
  return first;
}

export default async function AdminHoursPage() {
  const { hours } = await getOpeningHours();
  const byDay = new Map(hours.map((hour) => [hour.day_of_week, hour]));

  return (
    <div className="space-y-8">
      <AdminPageHeader
        title="Opening hours"
        description="Set lunch and evening opening times for each day. Mark closed days clearly for customers."
      />

      <AdminSection title="Weekly schedule">
        <AdminNoteBlock>
          <form
            action={copyOpeningHoursToWeek}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_auto] lg:items-end"
          >
            <AdminField label="Copy from day" id="source_day">
              <AdminSelect name="source_day" id="source_day" defaultValue="1">
                {[1, 2, 3, 4, 5, 6].map((day) => (
                  <option key={day} value={day}>
                    {weekdayLabel(day)}
                  </option>
                ))}
              </AdminSelect>
            </AdminField>
            <SubmitButton variant="secondary">
              Copy selected day to Tue-Sun
            </SubmitButton>
          </form>
        </AdminNoteBlock>

        <AdminInsetDividers className="mt-6">
          {[0, 1, 2, 3, 4, 5, 6].map((day) => {
            const row = byDay.get(day);
            const closed = row?.is_closed ?? false;
            return (
              <AdminExpandableRow
                key={day}
                summary={
                  <div>
                    <p className="font-semibold text-ink">{weekdayLabel(day)}</p>
                    <p className="text-admin-body text-ink-muted">
                      {formatOpeningHoursDaySummary(row, closed)}
                    </p>
                  </div>
                }
              >
                <form action={updateOpeningHour} className="space-y-4">
                  <input type="hidden" name="day_of_week" value={day} />
                  <AdminCheckbox
                    name="is_closed"
                    label="Closed all day"
                    defaultChecked={closed}
                  />
                  <div className={adminFormGrid}>
                    <AdminField label="Opens 1" id={`open-${day}`}>
                      <AdminInput
                        id={`open-${day}`}
                        name="open_time"
                        type="time"
                        defaultValue={row?.open_time?.slice(0, 5) ?? ""}
                      />
                    </AdminField>
                    <AdminField label="Closes 1" id={`close-${day}`}>
                      <AdminInput
                        id={`close-${day}`}
                        name="close_time"
                        type="time"
                        defaultValue={row?.close_time?.slice(0, 5) ?? ""}
                      />
                    </AdminField>
                    <AdminField label="Opens 2" id={`open2-${day}`}>
                      <AdminInput
                        id={`open2-${day}`}
                        name="second_open_time"
                        type="time"
                        defaultValue={row?.second_open_time?.slice(0, 5) ?? ""}
                      />
                    </AdminField>
                    <AdminField label="Closes 2" id={`close2-${day}`}>
                      <AdminInput
                        id={`close2-${day}`}
                        name="second_close_time"
                        type="time"
                        defaultValue={row?.second_close_time?.slice(0, 5) ?? ""}
                      />
                    </AdminField>
                  </div>
                  <div className={adminFormActions}>
                    <SubmitButton variant="secondary">Save day</SubmitButton>
                  </div>
                </form>
              </AdminExpandableRow>
            );
          })}
        </AdminInsetDividers>
      </AdminSection>
    </div>
  );
}