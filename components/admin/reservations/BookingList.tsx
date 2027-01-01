import type { BoardQuery } from "@/lib/reservations/board";
import { AdminReservationStatusPill } from "../ui/AdminStatusPill";
import { IconChevronRight, IconUser } from "../icons";
import type { AdminReservationRow } from "@/lib/reservations/admin-reservations";
import { formatBerlinDayLabel } from "@/lib/admin/sales/date-range";

export function BookingList({
  rows,
  selected,
  onSelect,
  mode,
}: {
  rows: AdminReservationRow[];
  selected?: string;
  onSelect: (r: AdminReservationRow) => void;
  mode: BoardQuery["view"] | "search";
}) {
  const groups: { label: string; bookings: AdminReservationRow[] }[] = [];
  // A pending page is newest first. Do not regroup non-adjacent days.
  for (const row of rows) {
    const label =
      mode === "overview"
        ? row.status === "pending"
          ? "Awaiting reply"
          : "Confirmed · Upcoming"
        : mode === "queue"
          ? "Newest first"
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
        const guests = bookings.reduce((n, x) => n + x.party_size, 0);
        return (
          <div key={label}>
            <div className="flex flex-wrap items-center justify-between gap-1 bg-surface-muted px-3 py-2 text-xs text-ink-muted sm:px-5">
              <strong className="tracking-wider uppercase">{label}</strong>
              <span>
                {guests} {guests === 1 ? "guest" : "guests"} on this page
              </span>
            </div>
            {bookings.map((r) => (
              <button
                type="button"
                aria-pressed={selected === r.id}
                key={r.id}
                onClick={() => onSelect(r)}
                className={`admin-focus-ring grid min-h-[72px] w-full grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-x-2 gap-y-1 border-b border-border px-3 py-3 text-left hover:bg-surface-subtle sm:grid-cols-[auto_minmax(0,1fr)_auto_auto_auto] sm:gap-x-4 sm:px-5 ${selected === r.id ? "bg-admin-accent-soft shadow-[inset_3px_0_var(--admin-accent)]" : ""}`}
              >
                <time
                  className="row-span-2 text-base font-semibold tabular-nums sm:row-span-1"
                  dateTime={r.reservation_date + "T" + r.reservation_time}
                >
                  {r.reservation_time.slice(0, 5)}
                  {(mode === "queue" || mode === "overview") && (
                    <small className="block text-xs font-normal text-ink-muted">
                      {formatBerlinDayLabel(r.reservation_date)}
                    </small>
                  )}
                </time>
                <span className="min-w-0 break-words font-semibold">
                  {r.customer_name}
                  <span className="block text-xs font-normal text-ink-muted">
                    <span className="hidden sm:inline">
                      {r.reservation_number}{" "}
                    </span>
                    {(r.notes || r.admin_note) && (
                      <span className="font-medium text-admin-accent">
                        Note
                      </span>
                    )}
                  </span>
                </span>
                <span className="row-span-2 flex items-center gap-1 sm:row-span-1">
                  <IconUser className="size-4" />
                  {r.party_size}
                  <span className="sr-only"> guests</span>
                </span>
                <span className="max-sm:col-start-2 max-sm:row-start-2">
                  <AdminReservationStatusPill status={r.status} />
                </span>
                <IconChevronRight className="row-span-2 size-4 text-ink-muted sm:row-span-1" />
              </button>
            ))}
          </div>
        );
      })}
    </>
  );
}
