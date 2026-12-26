"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { AddReservationModal } from "@/components/admin/AddReservationModal";
import {
  ReservationDetailDrawer,
  type ReservationPatchPayload,
} from "@/components/admin/ReservationDetailDrawer";
import {
  playAdminChime,
  playAdminConfirmChime,
} from "@/components/admin/admin-chime";
import {
  IconBellAlert,
  IconCalendar,
  IconPhone,
  IconRefresh,
  IconSpeakerWave,
} from "@/components/admin/icons";
import {
  AdminBadge,
  AdminButton,
  AdminEmptyState,
  AdminInput,
  AdminModal,
  AdminModalActions,
  AdminPageHeader,
  AdminReservationStatusPill,
  AdminTabs,
  AdminTextarea,
  inputClass,
} from "@/components/admin/ui";
import { AdminField } from "@/components/admin/ui/AdminField";
import {
  formatElapsedSince,
  formatRelativeSyncLabel,
} from "@/lib/admin/order-time";
import {
  berlinTodayYmd,
  computeReservationStats,
  filterAndGroupReservations,
  formatReservationDayLabel,
  formatReservationTimeHm,
  normalizeReservationDateYmd,
  readReservationsSoundEnabled,
  writeReservationsSoundEnabled,
  type AdminReservationRow,
  type ReservationDayGroup,
  type ReservationViewId,
} from "@/lib/reservations/admin-reservations";
import type { ReservationStatus } from "@/lib/reservations/types";

type ApiResponse = {
  reservations: AdminReservationRow[];
  pendingCount: number;
  restaurantName?: string;
};

const POLL_MS = 8000;

const soundListeners = new Set<() => void>();

function subscribeReservationsSound(callback: () => void) {
  soundListeners.add(callback);
  return () => {
    soundListeners.delete(callback);
  };
}

function notifyReservationsSoundChange() {
  for (const listener of soundListeners) {
    listener();
  }
}

function useReservationsSoundEnabled() {
  return useSyncExternalStore(
    subscribeReservationsSound,
    () => readReservationsSoundEnabled(window.localStorage),
    () => false,
  );
}

function rowAccentClass(status: ReservationStatus): string {
  switch (status) {
    case "pending":
      return "border-l-status-warning-border bg-status-warning-bg/20";
    case "confirmed":
      return "border-l-status-success-border bg-surface";
    case "completed":
      return "border-l-status-info-border bg-surface-muted/40";
    case "declined":
    case "cancelled":
      return "border-l-status-danger-border bg-surface-muted/40";
    default: {
      const _exhaustive: never = status;
      return _exhaustive;
    }
  }
}

export function ReservationsBoard() {
  const [rows, setRows] = useState<AdminReservationRow[]>([]);
  const [restaurantName, setRestaurantName] = useState("Pizzeria Adria");
  const [view, setView] = useState<ReservationViewId>("today");
  const [search, setSearch] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [lastSynced, setLastSynced] = useState<Date | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [busyRowId, setBusyRowId] = useState<string | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<{
    row: AdminReservationRow;
    status: "declined" | "cancelled";
  } | null>(null);
  const [confirmReason, setConfirmReason] = useState("");

  const soundOn = useReservationsSoundEnabled();
  const soundOnRef = useRef(soundOn);
  const seenPending = useRef<Set<string>>(new Set());
  const pendingBootstrapped = useRef(false);

  useEffect(() => {
    soundOnRef.current = soundOn;
  }, [soundOn]);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/reservations", { cache: "no-store" });
      if (!res.ok) {
        setErrorBanner("Could not refresh reservations. Retrying shortly.");
        return;
      }
      const json = (await res.json()) as ApiResponse;
      setRows(json.reservations);
      if (json.restaurantName?.trim()) {
        setRestaurantName(json.restaurantName.trim());
      }
      setLastSynced(new Date());
      setNowMs(Date.now());
      setErrorBanner((prev) =>
        prev?.startsWith("Could not refresh") ? null : prev,
      );

      let hasNewPending = false;
      for (const r of json.reservations) {
        if (r.status !== "pending") continue;
        if (seenPending.current.has(r.id)) continue;
        seenPending.current.add(r.id);
        if (pendingBootstrapped.current) {
          hasNewPending = true;
        }
      }
      if (hasNewPending && soundOnRef.current) {
        void playAdminChime();
      }
      pendingBootstrapped.current = true;
    } catch {
      setErrorBanner("Could not refresh reservations. Check connection.");
    }
  }, []);

  useEffect(() => {
    const boot = window.setTimeout(() => void load(), 0);
    const poll = window.setInterval(() => void load(), POLL_MS);
    const tick = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => {
      window.clearTimeout(boot);
      window.clearInterval(poll);
      window.clearInterval(tick);
    };
  }, [load]);

  const toggleSound = () => {
    const next = !soundOn;
    writeReservationsSoundEnabled(window.localStorage, next);
    notifyReservationsSoundChange();
    if (next) void playAdminConfirmChime();
  };

  const patchReservation = useCallback(
    async (id: string, body: ReservationPatchPayload): Promise<boolean> => {
      setBusyRowId(id);
      try {
        const res = await fetch(`/api/admin/reservations/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const json = (await res.json().catch(() => ({}))) as {
          error?: string;
          reservation?: AdminReservationRow;
        };
        if (!res.ok) {
          setErrorBanner(json.error ?? "Failed to update reservation.");
          return false;
        }
        if (json.reservation) {
          const updated = json.reservation;
          setRows((prev) =>
            prev.map((row) => (row.id === updated.id ? updated : row)),
          );
        } else {
          await load();
        }
        setErrorBanner(null);
        return true;
      } catch {
        setErrorBanner("Network error while updating reservation.");
        return false;
      } finally {
        setBusyRowId(null);
      }
    },
    [load],
  );

  const now = useMemo(() => new Date(nowMs), [nowMs]);
  const todayYmd = useMemo(() => berlinTodayYmd(now), [now]);

  const stats = useMemo(() => computeReservationStats(rows, now), [rows, now]);

  const pendingQueue = useMemo(() => {
    return rows
      .filter((r) => r.status === "pending")
      .sort((a, b) => {
        const d = normalizeReservationDateYmd(a.reservation_date).localeCompare(
          normalizeReservationDateYmd(b.reservation_date),
        );
        if (d !== 0) return d;
        return formatReservationTimeHm(a.reservation_time).localeCompare(
          formatReservationTimeHm(b.reservation_time),
        );
      });
  }, [rows]);

  const dayGroups = useMemo(
    () =>
      filterAndGroupReservations(rows, {
        view,
        selectedDate: selectedDate || null,
        search,
        now,
      }),
    [rows, view, selectedDate, search, now],
  );

  const selectedReservation = useMemo(
    () => rows.find((r) => r.id === selectedId) ?? null,
    [rows, selectedId],
  );

  const showPinnedQueue =
    pendingQueue.length > 0 && view !== "pending" && !selectedDate;

  const tabs = [
    { id: "today", label: "Today" },
    { id: "tomorrow", label: "Tomorrow" },
    { id: "upcoming", label: "Upcoming" },
    { id: "pending", label: "Pending", count: stats.pendingCount },
    { id: "past", label: "Past" },
    { id: "all", label: "All" },
  ] as const;

  const syncLabel = lastSynced
    ? formatRelativeSyncLabel(lastSynced, nowMs)
    : "Loading…";

  const headerDescription =
    stats.pendingCount > 0
      ? `${stats.pendingCount} pending ${stats.pendingCount === 1 ? "request" : "requests"} awaiting a reply · ${syncLabel}`
      : `Live host-stand schedule · ${syncLabel}`;

  const handleCreated = (created: AdminReservationRow) => {
    setRows((prev) => [created, ...prev]);
    if (created.status === "pending") {
      seenPending.current.add(created.id);
    }
    setAddOpen(false);
    setSelectedDate("");
    const createdDate = normalizeReservationDateYmd(created.reservation_date);
    if (createdDate !== todayYmd) {
      setView("upcoming");
    } else {
      setView("today");
    }
    setSelectedId(created.id);
  };

  const confirmQuickAction = async () => {
    if (!confirmTarget) return;
    const { row, status } = confirmTarget;
    const trimmedReason = confirmReason.trim();
    const payload: ReservationPatchPayload = { status };
    if (trimmedReason) {
      const existing = row.admin_note?.trim();
      payload.adminNote = existing
        ? `${existing}\n${trimmedReason}`
        : trimmedReason;
    }
    const ok = await patchReservation(row.id, payload);
    if (ok) {
      setConfirmTarget(null);
      setConfirmReason("");
    }
  };

  return (
    <div className="min-w-0 max-w-full space-y-4 sm:space-y-6">
      <AdminPageHeader title="Reservations" description={headerDescription}>
        <AdminButton
          variant="secondary"
          size="sm"
          onClick={toggleSound}
          aria-label={soundOn ? "Alerts On" : "Alerts Off"}
          title={soundOn ? "Alerts On" : "Alerts Off"}
          className="px-2.5 sm:min-h-[38px] sm:px-4 sm:text-admin-body"
        >
          {soundOn ? (
            <IconSpeakerWave className="h-4 w-4 shrink-0 text-status-success-text" />
          ) : (
            <IconBellAlert className="h-4 w-4 shrink-0" />
          )}
          <span className="sr-only sm:not-sr-only">
            Alerts {soundOn ? "On" : "Off"}
          </span>
        </AdminButton>
        <AdminButton
          variant="secondary"
          size="sm"
          onClick={() => void load()}
          aria-label="Refresh reservations"
          title="Refresh"
          className="px-2.5 sm:min-h-[38px] sm:px-4 sm:text-admin-body"
        >
          <IconRefresh className="h-4 w-4 shrink-0" />
          <span className="sr-only sm:not-sr-only">Refresh</span>
        </AdminButton>
        <AdminButton
          variant="primary"
          size="sm"
          onClick={() => setAddOpen(true)}
          className="sm:min-h-[38px] sm:px-4 sm:text-admin-body"
        >
          <span className="sm:hidden">+ Add</span>
          <span className="hidden sm:inline">+ Add reservation</span>
        </AdminButton>
      </AdminPageHeader>

      {errorBanner ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-status-danger-border bg-status-danger-bg px-3 py-2.5 text-admin-body text-status-danger-text sm:px-4"
        >
          <span className="min-w-0 flex-1 break-words">{errorBanner}</span>
          <AdminButton
            variant="ghost"
            size="sm"
            onClick={() => setErrorBanner(null)}
          >
            Dismiss
          </AdminButton>
        </div>
      ) : null}

      {showPinnedQueue ? (
        <section
          aria-label="Incoming requests"
          className="overflow-hidden rounded-card border border-status-warning-border bg-status-warning-bg/35 p-3 sm:p-4"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-ink">
                Incoming requests
              </h2>
              <AdminBadge variant="warning" className="admin-tabular">
                {pendingQueue.length}
              </AdminBadge>
            </div>
            <p className="hidden text-admin-caption text-ink-secondary sm:block">
              Tap a request to reply via phone, WhatsApp, or email.
            </p>
          </div>
          <div className="space-y-2">
            {pendingQueue.map((row) => (
              <ReservationRowCard
                key={row.id}
                row={row}
                todayYmd={todayYmd}
                nowMs={nowMs}
                showDate
                busy={busyRowId === row.id}
                onSelect={() => setSelectedId(row.id)}
                onAccept={() =>
                  void patchReservation(row.id, { status: "confirmed" })
                }
                onDecline={() => {
                  setConfirmReason("");
                  setConfirmTarget({ row, status: "declined" });
                }}
                onComplete={() =>
                  void patchReservation(row.id, { status: "completed" })
                }
              />
            ))}
          </div>
        </section>
      ) : null}

      <div className="flex min-w-0 flex-col gap-3">
        <AdminTabs
          scrollable
          ariaLabel="Filter reservations"
          tabs={tabs.map((t) => ({ ...t }))}
          activeId={selectedDate ? "" : view}
          onChange={(id) => {
            setSelectedDate("");
            setView(id as ReservationViewId);
          }}
        />
        <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <AdminInput
              type="search"
              placeholder="Search name, phone, #RES, table or note…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search reservations"
            />
          </div>
          <div className="flex min-w-0 items-center gap-2">
            <div className="relative min-w-0 flex-1 sm:flex-none">
              <IconCalendar className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                aria-label="Jump to date"
                className={`${inputClass} w-full min-w-0 max-w-full pl-9 sm:w-44`}
              />
            </div>
            {selectedDate ? (
              <AdminButton
                variant="secondary"
                size="sm"
                className="shrink-0"
                onClick={() => setSelectedDate("")}
              >
                Clear date
              </AdminButton>
            ) : null}
          </div>
        </div>
      </div>

      {dayGroups.length === 0 ? (
        <AdminEmptyState
          title={
            selectedDate
              ? `No reservations on ${formatReservationDayLabel(selectedDate, todayYmd)}`
              : view === "today"
                ? "No reservations for today"
                : "No reservations here"
          }
          description="New bookings from the website appear here automatically, or add a phone / walk-in booking."
        />
      ) : (
        <div className="space-y-5">
          {dayGroups.map((group) => (
            <DayScheduleSection
              key={group.dateYmd}
              group={group}
              todayYmd={todayYmd}
              nowMs={nowMs}
              busyRowId={busyRowId}
              onSelect={(id) => setSelectedId(id)}
              onAccept={(id) =>
                void patchReservation(id, { status: "confirmed" })
              }
              onDecline={(row) => {
                setConfirmReason("");
                setConfirmTarget({ row, status: "declined" });
              }}
              onComplete={(id) =>
                void patchReservation(id, { status: "completed" })
              }
            />
          ))}
        </div>
      )}

      <AddReservationModal
        open={addOpen}
        defaultDateYmd={selectedDate || todayYmd}
        onClose={() => setAddOpen(false)}
        onCreated={handleCreated}
      />

      <ReservationDetailDrawer
        reservation={selectedReservation}
        restaurantName={restaurantName}
        nowMs={nowMs}
        onClose={() => setSelectedId(null)}
        onPatch={patchReservation}
      />

      <AdminModal
        open={confirmTarget !== null}
        title={
          confirmTarget?.status === "declined"
            ? "Decline reservation?"
            : "Cancel reservation?"
        }
        description={
          confirmTarget
            ? `${confirmTarget.row.customer_name} · ${formatReservationDayLabel(
                confirmTarget.row.reservation_date,
                todayYmd,
              )} at ${formatReservationTimeHm(confirmTarget.row.reservation_time)} (${
                confirmTarget.row.party_size
              } ${confirmTarget.row.party_size === 1 ? "guest" : "guests"})`
            : undefined
        }
        onClose={() => {
          setConfirmTarget(null);
          setConfirmReason("");
        }}
        footer={
          <AdminModalActions
            onCancel={() => {
              setConfirmTarget(null);
              setConfirmReason("");
            }}
            onConfirm={() => void confirmQuickAction()}
            confirmLabel={
              confirmTarget?.status === "declined"
                ? "Decline booking"
                : "Cancel booking"
            }
            confirmVariant="danger"
            confirmDisabled={busyRowId !== null}
          />
        }
      >
        <AdminField
          label="Reason / internal note (optional)"
          id="res-quick-confirm-reason"
        >
          <AdminTextarea
            id="res-quick-confirm-reason"
            className="min-h-20"
            maxLength={500}
            value={confirmReason}
            onChange={(e) => setConfirmReason(e.target.value)}
            placeholder="e.g. Fully booked at this time, asked to call back."
          />
        </AdminField>
      </AdminModal>
    </div>
  );
}

function DayScheduleSection({
  group,
  todayYmd,
  nowMs,
  busyRowId,
  onSelect,
  onAccept,
  onDecline,
  onComplete,
}: {
  group: ReservationDayGroup;
  todayYmd: string;
  nowMs: number;
  busyRowId: string | null;
  onSelect: (id: string) => void;
  onAccept: (id: string) => void;
  onDecline: (row: AdminReservationRow) => void;
  onComplete: (id: string) => void;
}) {
  const shiftCovers = (list: AdminReservationRow[]) =>
    list
      .filter((r) => r.status === "confirmed")
      .reduce((sum, r) => sum + (Number(r.party_size) || 0), 0);

  return (
    <section className="min-w-0 overflow-hidden rounded-card border border-border bg-surface">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface-subtle px-3 py-2.5 sm:px-5 sm:py-3">
        <h2 className="min-w-0 truncate text-base font-semibold text-ink">
          {group.dayLabel}
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <AdminBadge variant="neutral" className="admin-tabular">
            {group.confirmedTables}{" "}
            {group.confirmedTables === 1 ? "table" : "tables"} ·{" "}
            {group.confirmedGuests}{" "}
            {group.confirmedGuests === 1 ? "guest" : "guests"}
          </AdminBadge>
          {group.pendingCount > 0 ? (
            <AdminBadge variant="warning" className="admin-tabular">
              {group.pendingCount} pending
            </AdminBadge>
          ) : null}
        </div>
      </header>

      <div className="divide-y divide-border">
        {group.lunch.length > 0 ? (
          <ShiftBlock
            label="Lunch (before 16:00)"
            covers={shiftCovers(group.lunch)}
            rows={group.lunch}
            todayYmd={todayYmd}
            nowMs={nowMs}
            busyRowId={busyRowId}
            onSelect={onSelect}
            onAccept={onAccept}
            onDecline={onDecline}
            onComplete={onComplete}
          />
        ) : null}
        {group.dinner.length > 0 ? (
          <ShiftBlock
            label="Dinner (16:00+)"
            covers={shiftCovers(group.dinner)}
            rows={group.dinner}
            todayYmd={todayYmd}
            nowMs={nowMs}
            busyRowId={busyRowId}
            onSelect={onSelect}
            onAccept={onAccept}
            onDecline={onDecline}
            onComplete={onComplete}
          />
        ) : null}
      </div>
    </section>
  );
}

function ShiftBlock({
  label,
  covers,
  rows,
  todayYmd,
  nowMs,
  busyRowId,
  onSelect,
  onAccept,
  onDecline,
  onComplete,
}: {
  label: string;
  covers: number;
  rows: AdminReservationRow[];
  todayYmd: string;
  nowMs: number;
  busyRowId: string | null;
  onSelect: (id: string) => void;
  onAccept: (id: string) => void;
  onDecline: (row: AdminReservationRow) => void;
  onComplete: (id: string) => void;
}) {
  return (
    <div className="min-w-0 p-2.5 sm:p-4">
      <div className="mb-2 flex items-center justify-between gap-2 px-1">
        <p className="text-admin-caption font-semibold uppercase tracking-wide text-ink-muted">
          {label}
        </p>
        <p className="text-admin-caption text-ink-subtle admin-tabular">
          {covers} confirmed {covers === 1 ? "cover" : "covers"}
        </p>
      </div>
      <div className="space-y-2">
        {rows.map((row) => (
          <ReservationRowCard
            key={row.id}
            row={row}
            todayYmd={todayYmd}
            nowMs={nowMs}
            busy={busyRowId === row.id}
            onSelect={() => onSelect(row.id)}
            onAccept={() => onAccept(row.id)}
            onDecline={() => onDecline(row)}
            onComplete={() => onComplete(row.id)}
          />
        ))}
      </div>
    </div>
  );
}

function ReservationRowCard({
  row,
  todayYmd,
  nowMs,
  showDate = false,
  busy,
  onSelect,
  onAccept,
  onDecline,
  onComplete,
}: {
  row: AdminReservationRow;
  todayYmd: string;
  nowMs: number;
  showDate?: boolean;
  busy: boolean;
  onSelect: () => void;
  onAccept: () => void;
  onDecline: () => void;
  onComplete: () => void;
}) {
  const timeHm = formatReservationTimeHm(row.reservation_time);
  const dayLabel = formatReservationDayLabel(row.reservation_date, todayYmd);

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
      className={[
        "group flex min-w-0 cursor-pointer flex-col gap-2.5 overflow-hidden rounded-control border border-border border-l-4 px-3 py-2.5 text-left transition hover:border-border-strong hover:bg-surface-subtle admin-focus-ring sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-3.5 sm:py-3",
        rowAccentClass(row.status),
      ].join(" ")}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
        {/* Mobile top line: time + guest name + status pill; flattens on sm+ */}
        <div className="flex min-w-0 items-center justify-between gap-2 sm:contents">
          <div className="shrink-0 sm:w-20">
            <p className="text-base font-semibold leading-tight text-ink admin-tabular">
              {timeHm}
            </p>
            {showDate ? (
              <p className="mt-0.5 hidden whitespace-nowrap text-admin-caption text-ink-muted sm:block">
                {dayLabel.split(" · ")[0]}
              </p>
            ) : (
              <p className="mt-0.5 hidden text-admin-caption text-ink-subtle admin-tabular sm:block">
                {row.reservation_number.split("-").pop()}
              </p>
            )}
          </div>
          <p className="min-w-0 flex-1 truncate font-semibold text-ink sm:hidden">
            {row.customer_name}
          </p>
          <span className="shrink-0 sm:hidden">
            <AdminReservationStatusPill status={row.status} />
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5 sm:gap-2">
            <p className="hidden truncate font-semibold text-ink sm:block">
              {row.customer_name}
            </p>
            <AdminBadge variant="neutral" className="admin-tabular">
              {row.party_size} {row.party_size === 1 ? "guest" : "guests"}
            </AdminBadge>
            {row.admin_note ? (
              <AdminBadge
                variant="info"
                className="max-w-full truncate sm:max-w-48"
              >
                {row.admin_note}
              </AdminBadge>
            ) : null}
            {row.notes ? (
              <AdminBadge variant="warning">Note</AdminBadge>
            ) : null}
          </div>
          <div className="mt-1 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-admin-caption text-ink-muted">
            <a
              href={`tel:${row.customer_phone}`}
              onClick={(e) => e.stopPropagation()}
              className="inline-flex min-w-0 items-center gap-1 break-all font-medium text-admin-accent underline-offset-2 hover:underline admin-tabular"
            >
              <IconPhone className="h-3.5 w-3.5 shrink-0" />
              {row.customer_phone}
            </a>
            {showDate ? <span className="min-w-0 break-words">{dayLabel}</span> : null}
            {row.status === "pending" ? (
              <span className="admin-tabular">
                Received {formatElapsedSince(row.created_at, nowMs)}
              </span>
            ) : null}
            {row.notes ? (
              <span className="line-clamp-2 min-w-0 break-words text-ink-secondary sm:line-clamp-1 sm:max-w-xs">
                “{row.notes}”
              </span>
            ) : null}
          </div>
        </div>
      </div>

      {row.status === "pending" || row.status === "confirmed" ? (
        <div
          className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end"
          onClick={(e) => e.stopPropagation()}
        >
          <span className="hidden sm:inline-flex">
            <AdminReservationStatusPill status={row.status} />
          </span>
          {row.status === "pending" ? (
            <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
              <AdminButton
                variant="primary"
                size="sm"
                className="w-full sm:w-auto"
                disabled={busy}
                onClick={onAccept}
              >
                Accept
              </AdminButton>
              <AdminButton
                variant="dangerSoft"
                size="sm"
                className="w-full sm:w-auto"
                disabled={busy}
                onClick={onDecline}
              >
                Decline
              </AdminButton>
            </div>
          ) : null}
          {row.status === "confirmed" ? (
            <AdminButton
              variant="secondary"
              size="sm"
              className="w-full sm:w-auto"
              disabled={busy}
              onClick={onComplete}
            >
              Complete
            </AdminButton>
          ) : null}
        </div>
      ) : (
        <div className="hidden shrink-0 items-center sm:flex sm:justify-end">
          <AdminReservationStatusPill status={row.status} />
        </div>
      )}
    </div>
  );
}
