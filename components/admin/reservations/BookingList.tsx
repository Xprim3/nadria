import type { BoardQuery } from "@/lib/reservations/board";
import { AdminReservationStatusPill } from "../ui/AdminStatusPill";
import { IconChevronRight, IconUser } from "../icons";
import type { AdminReservationRow } from "@/lib/reservations/admin-reservations";
import { formatBerlinDayLabel } from "@/lib/admin/sales/date-range";

export function BookingList({
  rows,
  today,
  selected,
  onSelect,
  mode,
}: {
  rows: AdminReservationRow[];
  today: string;
  selected?: string;
  onSelect: (r: AdminReservationRow) => void;
  mode: BoardQuery["view"] | "search";
}) {
  const groups: { label: string; bookings: AdminReservationRow[] }[] = [];
  // A pending page is newest first. Do not regroup non-adjacent days.
  for (const row of rows) {
    const label =
      mode === "queue"
        ? "Newest first"
        : mode === "confirmed" && row.reservation_date === today
          ? "Today"
          : mode === "day"
            ? row.reservation_time < "16:00"
              ? "Lunch"
              : "Dinner"
            : formatBerlinDayLabel(row.reservation_date);
    if (groups.at(-1)?.label !== label) groups.push({ label, bookings: [] });
    groups[groups.length - 1].bookings.push(row);
  }
  return (
    <>
      {groups.map(({ label, bookings }) => {
        return (
          <div key={label}>
            <h2 className="bg-surface-muted px-4 py-2 text-sm font-semibold text-ink-muted">
              {label}
            </h2>
            {bookings.map((r) => (
              <button
                type="button"
                aria-pressed={selected === r.id}
                key={r.id}
                onClick={() => onSelect(r)}
                className={`admin-focus-ring flex min-h-[72px] w-full items-center gap-2 border-b border-border px-3 py-3 text-left hover:bg-surface-subtle sm:gap-4 sm:px-5 ${selected === r.id ? "bg-admin-accent-soft shadow-[inset_3px_0_var(--admin-accent)]" : ""}`}
              >
                <time
                  className="w-[4.75rem] shrink-0 text-lg font-semibold tabular-nums"
                  dateTime={r.reservation_date + "T" + r.reservation_time}
                >
                  {r.reservation_time.slice(0, 5)}
                  {mode === "queue" && (
                    <small className="block text-xs font-normal text-ink-muted">
                      {r.reservation_date === today
                        ? "Today"
                        : formatBerlinDayLabel(r.reservation_date)}
                    </small>
                  )}
                </time>
                <span className="min-w-0 flex-1 font-semibold [overflow-wrap:anywhere]">
                  {r.customer_name}
                  {(r.notes || r.admin_note) && (
                    <span className="block text-xs font-medium text-admin-accent">
                      {r.notes ? "Guest request" : "Staff note"}
                    </span>
                  )}
                  {mode !== "confirmed" && mode !== "queue" && (
                    <span className="mt-1 block sm:hidden">
                      <AdminReservationStatusPill status={r.status} />
                    </span>
                  )}
                </span>
                {mode !== "confirmed" && mode !== "queue" && (
                  <span className="hidden sm:block">
                    <AdminReservationStatusPill status={r.status} />
                  </span>
                )}
                <span className="flex shrink-0 items-center gap-1 font-medium tabular-nums">
                  <IconUser className="size-4" />
                  {r.party_size}
                  <span className="sr-only"> guests</span>
                </span>
                <IconChevronRight className="size-4 shrink-0 text-ink-muted" />
              </button>
            ))}
          </div>
        );
      })}
    </>
  );
}
