"use client";

import { useState, useRef, useEffect, useSyncExternalStore } from "react";
import { AdminButton } from "./ui/AdminButton";
import { AdminDayPicker } from "./ui/AdminDayPicker";
import { AdminPagination } from "./ui/AdminPagination";

import { AdminSheet, AdminSheetClose } from "./ui/AdminSheet";
import { IconRefresh, IconBellAlert } from "./icons";
import { BookingList } from "./reservations/BookingList";
import { ReservationDetails } from "./reservations/ReservationDetails";
import { useReservations, type Edit } from "./reservations/useReservations";
import { playAdminConfirmChime } from "./admin-chime";
import { getTodayYmdInZone } from "@/lib/format";
import { SALES_BERLIN_TZ } from "@/lib/admin/sales/date-range";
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
  const [view, setView] = useState<BoardQuery["view"]>("queue");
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
          <div className="grid grid-cols-[1fr_1.2fr_1fr] gap-1 p-2">
            {(
              [
                ["queue", "Pending", summary?.pendingCount],
                ["confirmed", "Confirmed", summary?.confirmedCount],
                ["finished", "Finished", summary?.finishedCount],
              ] as const
            ).map(([tab, label, count]) => (
              <AdminButton
                key={tab}
                variant={mode === tab ? "primary" : "ghost"}
                aria-pressed={mode === tab}
                aria-label={label}
                className="min-h-16 flex-col !gap-0 !px-0 !text-sm"
                onClick={() => reset("active", tab)}
              >
                <span className="text-xl tabular-nums">{count ?? "–"}</span>
                {label}
              </AdminButton>
            ))}
          </div>
          <div className="flex items-center gap-1 border-y border-border p-2">
            <input
              type="search"
              aria-label="Search all dates"
              maxLength={100}
              placeholder="Search all"
              className="min-h-11 min-w-0 flex-1 rounded-xl bg-surface-muted px-3 text-base"
              value={search}
              onChange={(e) => {
                find(e.target.value);
                turn(1);
                pick(undefined);
              }}
            />
            {(["day", "history"] as const).map((tab) => (
              <AdminButton
                key={tab}
                variant={mode === tab ? "primary" : "secondary"}
                aria-pressed={mode === tab}
                className="min-h-11 !px-2 !text-sm"
                onClick={() => reset("active", tab)}
              >
                {tab === "day" ? "By date" : "History"}
              </AdminButton>
            ))}
          </div>
          {mode === "finished" && (
            <p className="px-4 py-2 text-sm text-ink-muted">
              Closed today · Moves to History at midnight
            </p>
          )}
          {mode === "search" && (
            <p className="px-4 py-2 text-sm text-ink-muted">
              Search results · All dates
            </p>
          )}
          {mode === "day" && (
            <div className="flex flex-wrap items-center justify-between gap-3 p-3">
              <AdminDayPicker value={day} today={today} onChange={daily} />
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
              {data && (
                <p className="text-sm text-ink-muted">
                  {data.active} active · {data.guests} confirmed guests
                </p>
              )}
            </div>
          )}
          {!data || page > (pages ?? 0) ? (
            <p className="p-6" role="status">
              {problem ? "Use Refresh to try again." : "Loading bookings…"}
            </p>
          ) : data.total === 0 ? (
            <div className="space-y-3 p-6 text-center">
              <p>
                {mode === "queue"
                  ? "No pending reservations."
                  : mode === "confirmed"
                    ? "No confirmed reservations."
                    : mode === "finished"
                      ? "No bookings closed today."
                      : "No matching bookings."}
              </p>
              {mode === "queue" && data.confirmedCount > 0 && (
                <AdminButton onClick={() => reset("active", "confirmed")}>
                  View confirmed ({data.confirmedCount})
                </AdminButton>
              )}
            </div>
          ) : (
            <>
              <BookingList
                today={today}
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
