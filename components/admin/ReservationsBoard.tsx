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
  AdminSection,
} from "@/components/admin/AdminUi";
import type { AdminReservationRow } from "@/lib/reservations/admin-reservations";
import type { ReservationStatus } from "@/lib/reservations/types";

type ApiResponse = { reservations: AdminReservationRow[]; pendingCount: number };

type FilterId = "all" | "pending" | "confirmed" | "past";

function formatTime(time: string) {
  const t = time.slice(0, 5);
  return `${t}`;
}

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
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((r) => (
            <li key={r.id}>
              <AdminSection>
                <div className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <LinkBlock r={r} />
                    <AdminReservationStatusPill status={r.status} />
                  </div>
                  <div className="flex flex-wrap gap-2 border-t border-[#e7e5e4] pt-3">
                    {r.status === "pending" ? (
                      <>
                        <AdminButton variant="primary" onClick={() => patch(r.id, "confirmed")}>
                          Confirm
                        </AdminButton>
                        <AdminButton variant="dangerSoft" onClick={() => patch(r.id, "declined")}>
                          Decline
                        </AdminButton>
                      </>
                    ) : null}
                    {r.status === "confirmed" ? (
                      <>
                        <AdminButton variant="primary" onClick={() => patch(r.id, "completed")}>
                          Complete
                        </AdminButton>
                        <AdminButton variant="secondary" onClick={() => patch(r.id, "cancelled")}>
                          Cancel
                        </AdminButton>
                      </>
                    ) : null}
                  </div>
                </div>
              </AdminSection>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function LinkBlock({ r }: { r: AdminReservationRow }) {
  return (
    <div>
      <p className="font-semibold tabular-nums text-[#1c1917]">
        {r.reservation_number}
      </p>
      <p className="mt-1 text-lg font-semibold tabular-nums text-[#1c1917]">
        {r.reservation_date} · {formatTime(r.reservation_time)}
      </p>
      <span className="mt-2 inline-flex rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-stone-800">
        {r.party_size} guests
      </span>
      <p className="mt-3 text-sm text-[#1c1917]">
        <span className="font-medium">{r.customer_name}</span>
        <br />
        <a
          href={`tel:${r.customer_phone}`}
          className="tabular-nums text-[#6e1919] underline-offset-2 hover:underline"
        >
          {r.customer_phone}
        </a>
        {r.customer_email ? (
          <>
            <br />
            <a
              href={`mailto:${r.customer_email}`}
              className="text-[#6e1919] underline-offset-2 hover:underline"
            >
              {r.customer_email}
            </a>
          </>
        ) : null}
      </p>
      {r.notes ? (
        <div className="mt-2">
          <AdminNoteBlock>
            <span className="font-medium text-[#1c1917]">Note:</span> {r.notes}
          </AdminNoteBlock>
        </div>
      ) : null}
    </div>
  );
}