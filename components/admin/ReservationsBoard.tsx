"use client";

import { useState, useRef, useEffect, useSyncExternalStore } from "react";
import { AdminButton } from "./ui/AdminButton";
import { AdminDayPicker } from "./ui/AdminDayPicker";
import { AdminPagination } from "./ui/AdminPagination";
import { AdminMetric } from "./ui/AdminMetric";
import { AdminSheet, AdminSheetClose } from "./ui/AdminSheet";
import {
  IconClock,
  IconCalendar,
  IconUser,
  IconRefresh,
  IconBellAlert,
} from "./icons";
import { BookingList } from "./reservations/BookingList";
import { ReservationDetails } from "./reservations/ReservationDetails";
import { useReservations, type Edit } from "./reservations/useReservations";
import { playAdminConfirmChime } from "./admin-chime";
import { getTodayYmdInZone } from "@/lib/format";
import {
  formatBerlinDayLabel,
  formatBerlinDayShort,
  SALES_BERLIN_TZ,
} from "@/lib/admin/sales/date-range";
import {
  filters,
  type Filter,
  type BoardQuery,
} from "@/lib/reservations/board";
import {
  reservationStatusLabel,
  type AdminReservationRow,
} from "@/lib/reservations/admin-reservations";

const smallScreen = "(max-width: 900px)";
function subscribe(update: () => void) {
  const media = window.matchMedia(smallScreen);
  media.addEventListener("change", update);
  return () => media.removeEventListener("change", update);
}
function todayBerlin() {
  return getTodayYmdInZone(SALES_BERLIN_TZ);
}

export function ReservationsBoard({ onClose }: { onClose?: () => void }) {
  const mobile = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(smallScreen).matches,
    () => false,
  );
  const [today, setToday] = useState(todayBerlin);
  const [chosenDate, date] = useState("");
  const day = chosenDate || today;
  const [view, setView] = useState<BoardQuery["view"]>("overview");
  const [status, filter] = useState<Filter>("active");
  const [search, find] = useState("");
  const [page, turn] = useState(1);
  const [sound, toggle] = useState(false);
  const [selected, pick] = useState<AdminReservationRow>();
  const [notice, announce] = useState("");
  const top = useRef<HTMLDivElement>(null);
  const mode = search.trim() ? "search" : view;
  const size = mobile ? 5 : 10;
  const { data, summary, problem, load, saving, save } = useReservations(
    {
      view,
      status,
      search: search.trim(),
      date: day,
      page,
      size,
    },
    sound,
  );
  const pages = data ? Math.max(1, Math.ceil(data.total / size)) : null;
  useEffect(() => {
    const timer = setInterval(() => setToday(todayBerlin()), 60000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!pages || page <= pages) return;
    const timer = setTimeout(() => turn(pages), 0);
    return () => clearTimeout(timer);
  }, [pages, page]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => announce(""), 3500);
    return () => clearTimeout(timer);
  }, [notice]);
  function reset(
    next: Filter = "active",
    nextView: BoardQuery["view"] = "day",
  ) {
    filter(next);
    setView(nextView);
    find("");
    turn(1);
    pick(undefined);
    announce("");
  }
  function daily(d: string) {
    date(d === today ? "" : d);
    reset();
  }
  const caption = day === today ? "Today" : formatBerlinDayShort(day);
  const current = data?.reservations.find((x) => x.id === selected?.id);
  const row = selected ?? (!mobile ? data?.reservations[0] : undefined);
  const stale =
    !!selected && !!data && (!current || current.version !== selected.version);
  async function update(r: AdminReservationRow, edit: Edit) {
    if (!(await save(r, edit))) return false;
    announce(
      edit.status
        ? r.customer_name + " · " + reservationStatusLabel(edit.status)
        : "Staff note saved",
    );
    pick((prev) => (prev?.id === r.id ? undefined : prev));
    return true;
  }
  function renderSheet(body: React.ReactNode, footer?: React.ReactNode) {
    return (
      <ReservationSheet footer={footer} onDismiss={() => pick(undefined)}>
        {body}
      </ReservationSheet>
    );
  }
  const details =
    row &&
    (!stale ? (
      <ReservationDetails
        key={row.id + row.version}
        row={row}
        renderSheet={mobile ? renderSheet : undefined}
        saving={saving}
        onReview={() => pick(row)}
        onSave={(edit) => update(row, edit)}
      />
    ) : (
      <div role="alert" className="space-y-3">
        <p>
          This booking changed or moved off this page. Review the latest
          information before editing.
        </p>
        <AdminButton onClick={() => pick(current)}>Review bookings</AdminButton>
      </div>
    ));
  return (
    <div className="min-w-0 space-y-4 text-ink">
      <div
        className={`flex items-center justify-between gap-1 ${onClose ? "sticky top-0 z-10 bg-background py-1" : ""}`}
      >
        <h1 className="text-lg min-[370px]:text-2xl font-semibold tracking-tight sm:text-3xl">
          Reservations
        </h1>
        <div className="flex gap-0.5 sm:gap-2">
          <AdminButton
            aria-label="Reservation sound"
            aria-pressed={sound}
            variant={sound ? "primary" : "secondary"}
            className="min-h-11 max-sm:w-11 max-sm:!px-0"
            onClick={() => {
              if (!sound) void playAdminConfirmChime();
              toggle(!sound);
            }}
          >
            <IconBellAlert className="size-5" />
            <span className="hidden sm:inline">
              Sound {sound ? "on" : "off"}
            </span>
          </AdminButton>
          <AdminButton
            aria-label="Refresh reservations"
            className="min-h-11 max-sm:w-11 max-sm:!px-0"
            onClick={() => void load()}
          >
            <IconRefresh className="size-5" />
            <span className="hidden sm:inline">Refresh</span>
          </AdminButton>
          {onClose && (
            <AdminSheetClose title="Reservations" onClose={onClose} />
          )}
        </div>
      </div>
      <div className="grid grid-cols-3 gap-1.5 sm:gap-4">
        <AdminMetric
          icon={<IconClock className="size-6" />}
          label="Awaiting reply"
          caption="All dates"
          active={mode === "queue"}
          warning
          count={summary?.pendingCount ?? "–"}
          onClick={() => reset("active", "queue")}
        />
        <AdminMetric
          icon={<IconCalendar className="size-6" />}
          label="Active bookings"
          caption={caption}
          active={mode === "day" && status === "active"}
          count={summary?.active ?? "–"}
          onClick={() => reset()}
        />
        <AdminMetric
          icon={<IconUser className="size-6" />}
          label="Confirmed guests"
          caption={caption}
          active={mode === "day" && status === "confirmed"}
          count={summary?.guests ?? "–"}
          onClick={() => reset("confirmed")}
        />
      </div>
      {problem && (
        <div
          role="alert"
          className="rounded-lg bg-status-danger-bg p-3 text-status-danger-text"
        >
          {problem}
        </div>
      )}
      {notice && (
        <div
          role="status"
          className="rounded-lg bg-status-success-bg p-3 text-status-success-text"
        >
          {notice}
        </div>
      )}
      <div className="grid min-w-0 items-start gap-4 min-[901px]:grid-cols-[minmax(0,1fr)_minmax(285px,30%)]">
        <div
          ref={top}
          className="min-w-0 scroll-mt-20 overflow-hidden rounded-2xl border border-border bg-surface"
        >
          <div className="grid grid-cols-3 gap-1 border-b border-border p-2">
            {(["overview", "day", "history"] as const).map((tab) => (
              <AdminButton
                key={tab}
                variant={mode === tab ? "primary" : "ghost"}
                aria-pressed={mode === tab}
                className="min-h-11 !px-1"
                onClick={() => reset("active", tab)}
              >
                {
                  { overview: "Overview", day: "By date", history: "History" }[
                    tab
                  ]
                }
              </AdminButton>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-3 sm:p-4">
            {view === "day" && (
              <AdminDayPicker value={day} today={today} onChange={daily} />
            )}
            <input
              type="search"
              aria-label="Search all dates"
              maxLength={100}
              placeholder="Name, phone, email or ID"
              className="min-h-11 min-w-0 flex-[1_1_210px] rounded-lg border border-border-strong px-3 text-base"
              value={search}
              onChange={(e) => {
                find(e.target.value);
                turn(1);
                pick(undefined);
              }}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-1 p-3 sm:p-4">
            <h2 className="font-semibold">
              {mode === "queue"
                ? "Awaiting reply · All dates"
                : mode === "overview"
                  ? "Pending & upcoming"
                  : mode === "history"
                    ? "Booking history"
                    : mode === "search"
                      ? "Search results · All dates"
                      : formatBerlinDayLabel(day)}
            </h2>
            {mode !== "day" ? (
              <span className="rounded-full bg-surface-muted px-2.5 py-0.5 text-sm font-semibold tabular-nums">
                {data?.total ?? "–"}
              </span>
            ) : (
              <select
                aria-label="Filter by status"
                className="min-h-10 rounded-lg border border-border px-2 text-sm"
                value={status}
                onChange={(e) => reset(e.target.value as Filter)}
              >
                {filters.map((x) => (
                  <option key={x} value={x}>
                    {x === "all"
                      ? "All statuses"
                      : x === "active"
                        ? "Active"
                        : reservationStatusLabel(x)}
                  </option>
                ))}
              </select>
            )}
          </div>
          {!data || page > (pages ?? 0) ? (
            <p className="p-6" role="status">
              {problem ? "Use Refresh to try again." : "Loading bookings…"}
            </p>
          ) : data.total === 0 ? (
            <div className="space-y-3 p-6 text-center">
              <p>
                {mode === "queue"
                  ? "All caught up. No requests awaiting a reply."
                  : mode === "overview"
                    ? "No pending or upcoming bookings."
                    : "No matching bookings."}
              </p>
              <AdminButton
                onClick={() =>
                  reset("active", mode === "overview" ? "history" : "overview")
                }
              >
                {mode === "overview" ? "View history" : "Show overview"}
              </AdminButton>
            </div>
          ) : (
            <>
              <BookingList
                rows={data.reservations}
                mode={mode}
                selected={row?.id}
                onSelect={pick}
              />
              <AdminPagination
                page={page}
                size={size}
                total={data.total}
                disabled={saving}
                onPage={(n) => {
                  turn(n);
                  pick(undefined);
                  top.current?.scrollIntoView({ block: "start" });
                }}
              />
            </>
          )}
        </div>
        {mobile ? (
          selected && (stale ? renderSheet(details) : details)
        ) : (
          <aside
            className={`rounded-2xl border border-border bg-surface p-4 ${onClose ? "" : "sticky top-4"}`}
          >
            {details ?? "Select a booking to view details."}
          </aside>
        )}
      </div>
    </div>
  );
}

function ReservationSheet({
  footer,
  children,
  onDismiss,
}: {
  footer?: React.ReactNode;
  children: React.ReactNode;
  onDismiss: () => void;
}) {
  const [open, setOpen] = useState(true);
  return (
    <AdminSheet
      title="Reservation"
      footer={footer}
      open={open}
      onClose={() => setOpen(false)}
      onExitComplete={onDismiss}
    >
      {children}
    </AdminSheet>
  );
}
