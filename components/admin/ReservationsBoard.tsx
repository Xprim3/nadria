"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  playAdminChime,
  playAdminConfirmChime,
} from "@/components/admin/admin-chime";
import type { AdminReservationRow } from "@/lib/reservations/admin-reservations";
import { reservationStatusLabel } from "@/lib/reservations/admin-reservations";
import type { ReservationStatus } from "@/lib/reservations/types";

type ApiResponse = { reservations: AdminReservationRow[]; pendingCount: number };

function statusTone(status: ReservationStatus) {
  switch (status) {
    case "pending":
      return "bg-amber-100 text-amber-950";
    case "confirmed":
      return "bg-emerald-100 text-emerald-950";
    case "declined":
      return "bg-red-100 text-red-950";
    case "cancelled":
      return "bg-zinc-200 text-zinc-800";
    case "completed":
      return "bg-sky-100 text-sky-950";
    default: {
      const _exhaustive: never = status;
      return _exhaustive;
    }
  }
}

function formatTime(time: string) {
  const t = time.slice(0, 5);
  return `${t} Uhr`;
}

export function ReservationsBoard() {
  const [rows, setRows] = useState<AdminReservationRow[]>([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [soundOn, setSoundOn] = useState(false);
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
    return { pending, upcoming, done };
  }, [rows]);

  const patch = async (id: string, status: ReservationStatus) => {
    await fetch(`/api/admin/reservations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    await load();
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-900">Reservations</h1>
          <p className="mt-1 text-sm text-zinc-600">
            {pendingCount > 0
              ? `${pendingCount} pending request${pendingCount === 1 ? "" : "s"}`
              : "No pending requests"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() =>
              setSoundOn((v) => {
                const next = !v;
                if (next) void playAdminConfirmChime();
                return next;
              })
            }
            className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm font-medium text-zinc-800"
          >
            Sound {soundOn ? "On" : "Off"}
          </button>
          <button
            type="button"
            onClick={() => void load()}
            className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm font-medium text-zinc-800"
          >
            Refresh
          </button>
        </div>
      </div>

      <ReservationSection title="Pending" items={grouped.pending} onPatch={patch} />
      <ReservationSection title="Confirmed" items={grouped.upcoming} onPatch={patch} />
      <ReservationSection title="Past / closed" items={grouped.done} onPatch={patch} />
    </div>
  );
}

function ReservationSection({
  title,
  items,
  onPatch,
}: {
  title: string;
  items: AdminReservationRow[];
  onPatch: (id: string, status: ReservationStatus) => void;
}) {
  if (items.length === 0) return null;
  return (
    <section>
      <h2 className="text-lg font-semibold text-zinc-900">{title}</h2>
      <ul className="mt-3 space-y-3">
        {items.map((r) => (
          <li
            key={r.id}
            className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-zinc-900">{r.reservation_number}</p>
                <p className="mt-1 text-sm text-zinc-700">
                  {r.reservation_date} · {formatTime(r.reservation_time)} ·{" "}
                  {r.party_size} guests
                </p>
                <p className="mt-2 text-sm text-zinc-800">
                  {r.customer_name} · {r.customer_phone}
                  {r.customer_email ? ` · ${r.customer_email}` : ""}
                </p>
                {r.notes ? (
                  <p className="mt-1 text-sm text-zinc-600">Note: {r.notes}</p>
                ) : null}
              </div>
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusTone(r.status)}`}
              >
                {reservationStatusLabel(r.status)}
              </span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {r.status === "pending" ? (
                <>
                  <ActionButton
                    label="Confirm"
                    onClick={() => onPatch(r.id, "confirmed")}
                  />
                  <ActionButton
                    label="Decline"
                    variant="muted"
                    onClick={() => onPatch(r.id, "declined")}
                  />
                </>
              ) : null}
              {r.status === "confirmed" ? (
                <>
                  <ActionButton
                    label="Complete"
                    onClick={() => onPatch(r.id, "completed")}
                  />
                  <ActionButton
                    label="Cancel"
                    variant="muted"
                    onClick={() => onPatch(r.id, "cancelled")}
                  />
                </>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ActionButton({
  label,
  onClick,
  variant = "primary",
}: {
  label: string;
  onClick: () => void;
  variant?: "primary" | "muted";
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        variant === "primary"
          ? "rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
          : "rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-800"
      }
    >
      {label}
    </button>
  );
}