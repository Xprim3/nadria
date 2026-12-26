"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  playAdminChime,
  playAdminConfirmChime,
} from "@/components/admin/admin-chime";
import {
  AdminButton,
  AdminEmptyState,
  AdminFilterTabs,
  AdminNoteBlock,
  AdminPageHeader,
  AdminReservationStatusPill,
  AdminTable,
  type AdminTableColumn,
} from "@/components/admin/AdminUi";
import { IconCalendar } from "@/components/admin/icons";
import { AdminBadge } from "@/components/admin/ui/AdminBadge";
import { formatAdminReservationWhen } from "@/lib/admin/admin-reservation-display";
import type { AdminReservationRow } from "@/lib/reservations/admin-reservations";
import type { ReservationStatus } from "@/lib/reservations/types";

type ApiResponse = { reservations: AdminReservationRow[]; pendingCount: number };

type FilterId = "all" | "pending" | "confirmed" | "past";

export function ReservationsBoard() {
  const [rows, setRows] = useState<AdminReservationRow[]>([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [soundOn, setSoundOn] = useState(false);
  const [filter, setFilter] = useState<FilterId>("all");
  const seenPending = useRef<Set<string>>(new Set());
  const pendingBootstrapped = useRef(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/reservations", { cache: "no-store" });
    if (!res.ok) return;
    const json = (await res.json()) as ApiResponse;
    setRows(json.reservations);
    setPendingCount(json.pendingCount);

    for (const r of json.reservations) {
      if (r.status !== "pending") continue;
      if (seenPending.current.has(r.id)) continue;
      seenPending.current.add(r.id);
      if (pendingBootstrapped.current && soundOn) {
        void playAdminChime();
      }
    }
    pendingBootstrapped.current = true;
  }, [soundOn]);

  useEffect(() => {
    const tick = () => void load();
    const boot = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 8000);
    return () => {
      window.clearTimeout(boot);
      window.clearInterval(id);
    };
  }, [load]);

  const grouped = useMemo(() => {
    const pending: AdminReservationRow[] = [];
    const upcoming: AdminReservationRow[] = [];
    const done: AdminReservationRow[] = [];
    for (const r of rows) {
      if (r.status === "pending") pending.push(r);
      else if (r.status === "confirmed") upcoming.push(r);
      else done.push(r);
    }
    return { pending, upcoming, done, all: rows };
  }, [rows]);

  const filtered = useMemo(() => {
    switch (filter) {
      case "pending":
        return grouped.pending;
      case "confirmed":
        return grouped.upcoming;
      case "past":
        return grouped.done;
      case "all":
        return grouped.all;
      default: {
        const _exhaustive: never = filter;
        return _exhaustive;
      }
    }
  }, [filter, grouped]);

  const patch = async (id: string, status: ReservationStatus) => {
    await fetch(`/api/admin/reservations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    await load();
  };

  const tabs = [
    { id: "all", label: "All", count: rows.length },
    { id: "pending", label: "Pending", count: grouped.pending.length },
    { id: "confirmed", label: "Confirmed", count: grouped.upcoming.length },
    { id: "past", label: "Past", count: grouped.done.length },
  ] as const;

  const columns: AdminTableColumn<AdminReservationRow>[] = [
    {
      id: "booking",
      header: "Booking",
      mobileFullWidth: true,
      cell: (r) => <ReservationSummary r={r} />,
    },
    {
      id: "party",
      header: "Guests",
      numeric: true,
      cell: (r) => (
        <AdminBadge variant="neutral" className="font-mono tabular-nums">
          {r.party_size} guests
        </AdminBadge>
      ),
    },
    {
      id: "status",
      header: "Status",
      cell: (r) => <AdminReservationStatusPill status={r.status} />,
    },
    {
      id: "actions",
      header: "Actions",
      mobileLabel: "Actions",
      cell: (r) => <ReservationActions r={r} onPatch={patch} />,
    },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Reservations"
        description={
          pendingCount > 0
            ? `${pendingCount} pending ${pendingCount === 1 ? "request" : "requests"} awaiting a reply.`
            : "Table booking requests from the public storefront."
        }
      >
        <AdminButton
          variant="secondary"
          onClick={() =>
            setSoundOn((v) => {
              const next = !v;
              if (next) void playAdminConfirmChime();
              return next;
            })
          }
        >
          Sound {soundOn ? "On" : "Off"}
        </AdminButton>
        <AdminButton variant="secondary" onClick={() => void load()}>
          Refresh
        </AdminButton>
      </AdminPageHeader>

      <AdminFilterTabs
        tabs={tabs.map((t) => ({ ...t }))}
        activeId={filter}
        onChange={(id) => setFilter(id as FilterId)}
      />

      {filtered.length === 0 ? (
        <AdminEmptyState
          title="No reservations here"
          description="New table requests show up as soon as guests submit the form on /bestellen."
        />
      ) : (
        <AdminTable
          caption="Reservations"
          rows={filtered}
          getRowKey={(r) => r.id}
          columns={columns}
        />
      )}
    </div>
  );
}

function ReservationSummary({ r }: { r: AdminReservationRow }) {
  const whenLabel = formatAdminReservationWhen(
    r.reservation_date,
    r.reservation_time,
  );

  return (
    <div className="min-w-0 space-y-3">
      <p className="text-admin-caption font-medium uppercase tracking-wide text-ink-muted admin-tabular">
        {r.reservation_number}
      </p>

      <p className="flex min-w-0 items-start gap-2 text-base font-semibold leading-snug text-ink sm:text-lg">
        <IconCalendar
          className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted"
          aria-hidden
        />
        <span className="min-w-0 break-words">{whenLabel}</span>
      </p>

      <div className="space-y-1.5 border-t border-border pt-3">
        <p className="text-admin-body font-semibold text-ink">{r.customer_name}</p>
        <ul className="space-y-1 text-admin-body">
          <li>
            <a
              href={`tel:${r.customer_phone}`}
              className="inline-block max-w-full break-all text-admin-accent underline-offset-2 hover:underline admin-tabular"
            >
              {r.customer_phone}
            </a>
          </li>
          {r.customer_email ? (
            <li>
              <a
                href={`mailto:${r.customer_email}`}
                className="inline-block max-w-full break-all text-admin-accent underline-offset-2 hover:underline"
              >
                {r.customer_email}
              </a>
            </li>
          ) : null}
        </ul>
      </div>

      {r.notes ? (
        <AdminNoteBlock>
          <span className="font-medium text-ink">Note:</span> {r.notes}
        </AdminNoteBlock>
      ) : null}
    </div>
  );
}

function ReservationActions({
  r,
  onPatch,
}: {
  r: AdminReservationRow;
  onPatch: (id: string, status: ReservationStatus) => Promise<void>;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {r.status === "pending" ? (
        <>
          <AdminButton variant="primary" onClick={() => void onPatch(r.id, "confirmed")}>
            Confirm
          </AdminButton>
          <AdminButton variant="dangerSoft" onClick={() => void onPatch(r.id, "declined")}>
            Decline
          </AdminButton>
        </>
      ) : null}
      {r.status === "confirmed" ? (
        <>
          <AdminButton variant="primary" onClick={() => void onPatch(r.id, "completed")}>
            Complete
          </AdminButton>
          <AdminButton variant="secondary" onClick={() => void onPatch(r.id, "cancelled")}>
            Cancel
          </AdminButton>
        </>
      ) : null}
    </div>
  );
}