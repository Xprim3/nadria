import { copyOpeningHoursToWeek, updateOpeningHour } from "@/app/admin/actions";
import {
  AdminExpandableRow,
  AdminInsetDividers,
  AdminNoteBlock,
  AdminPageHeader,
  AdminPanel,
  Field,
  adminFormActions,
  adminFormGrid,
  inputClass,
} from "@/components/admin/AdminUi";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { getOpeningHours } from "@/lib/admin/data";
import { weekdayLabel } from "@/lib/format";

export const metadata = { title: "Hours" };
export const dynamic = "force-dynamic";

export default async function AdminHoursPage() {
  const { hours } = await getOpeningHours();
  const byDay = new Map(hours.map((hour) => [hour.day_of_week, hour]));

  return (
    <div className="space-y-8">
      <AdminPageHeader
        title="Opening hours"
        description="Set lunch and evening opening times for each day. Mark closed days clearly for customers."
      />

      <AdminPanel title="Weekly schedule">
        <AdminNoteBlock>
          <form
            action={copyOpeningHoursToWeek}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_auto] lg:items-end"
          >
            <Field label="Copy from day">
              <select name="source_day" className={inputClass} defaultValue="1">
                {[1, 2, 3, 4, 5, 6].map((day) => (
                  <option key={day} value={day}>
                    {weekdayLabel(day)}
                  </option>
                ))}
              </select>
            </Field>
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
                    <p className="font-semibold text-[#1c1917]">{weekdayLabel(day)}</p>
                    <p className="text-sm text-[#57534e]">
                      {closed
                        ? "Closed"
                        : `${row?.open_time?.slice(0, 5) ?? "?"} - ${row?.close_time?.slice(0, 5) ?? "?"}`}
                    </p>
                  </div>
                }
              >
                <form action={updateOpeningHour} className="space-y-4">
                  <input type="hidden" name="day_of_week" value={day} />
                  <label className="flex min-h-[44px] items-center gap-2 text-sm text-[#57534e]">
                    <input
                      name="is_closed"
                      type="checkbox"
                      defaultChecked={closed}
                    />
                    Closed all day
                  </label>
                  <div className={adminFormGrid}>
                    <Field label="Opens 1">
                      <input
                        className={inputClass}
                        name="open_time"
                        type="time"
                        defaultValue={row?.open_time?.slice(0, 5) ?? ""}
                      />
                    </Field>
                    <Field label="Closes 1">
                      <input
                        className={inputClass}
                        name="close_time"
                        type="time"
                        defaultValue={row?.close_time?.slice(0, 5) ?? ""}
                      />
                    </Field>
                    <Field label="Opens 2">
                      <input
                        className={inputClass}
                        name="second_open_time"
                        type="time"
                        defaultValue={row?.second_open_time?.slice(0, 5) ?? ""}
                      />
                    </Field>
                    <Field label="Closes 2">
                      <input
                        className={inputClass}
                        name="second_close_time"
                        type="time"
                        defaultValue={row?.second_close_time?.slice(0, 5) ?? ""}
                      />
                    </Field>
                  </div>
                  <div className={adminFormActions}>
                    <SubmitButton variant="secondary">Save day</SubmitButton>
                  </div>
                </form>
              </AdminExpandableRow>
            );
          })}
        </AdminInsetDividers>
      </AdminPanel>
    </div>
  );
}