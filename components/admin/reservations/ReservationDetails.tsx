"use client";
import { useState } from "react";
import { AdminButton } from "../ui/AdminButton";
import { AdminReservationStatusPill } from "../ui/AdminStatusPill";
import { IconClock, IconPhone, IconUser, IconCalendar } from "../icons";
import { transitions } from "@/lib/reservations/board";
import type { AdminReservationRow } from "@/lib/reservations/admin-reservations";
import type { ReservationStatus } from "@/lib/reservations/types";
import { formatBerlinDayLabel } from "@/lib/admin/sales/date-range";
import type { Edit } from "./useReservations";

const names = {
  confirmed: "Confirm",
  declined: "Decline",
  cancelled: "Cancel",
  completed: "Complete",
  pending: "Pending",
};
export function ReservationDetails({
  row: r,
  saving,
  onSave,
  onReview,
}: {
  row: AdminReservationRow;
  saving: boolean;
  onReview: () => void;
  onSave: (edit: Edit) => Promise<boolean>;
}) {
  const [decision, ask] = useState<ReservationStatus>();
  const [draft, setDraft] = useState<string>();
  const [error, setError] = useState("");
  const dirty = draft !== undefined && draft !== (r.admin_note ?? "");
  async function save(status?: ReservationStatus) {
    setError("");
    try {
      if (await onSave({ status, adminNote: dirty ? draft : undefined })) {
        setDraft(undefined);
        ask(undefined);
      }
    } catch (e) {
      setError(
        e instanceof Error && e.message === "conflict"
          ? "This booking changed. Review the latest details before trying again."
          : "Could not verify the update. Refresh before trying again.",
      );
      ask(undefined);
    }
  }
  return (
    <div
      className="space-y-4 text-sm"
      onFocus={onReview}
      onPointerDown={onReview}
    >
      <div className="flex items-center justify-between gap-2">
        <strong>Booking details</strong>
        <span className="break-all text-xs text-ink-muted">
          {r.reservation_number}
        </span>
      </div>
      <div className="grid justify-items-center gap-2 border-b border-border pb-4">
        <div
          aria-hidden
          className="grid size-12 place-items-center rounded-full bg-admin-accent-soft text-lg font-semibold text-admin-accent"
        >
          {r.customer_name
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map((n) => n[0])
            .join("")
            .toUpperCase()}
        </div>
        <h3 className="max-w-full break-words text-center text-xl font-semibold">
          {r.customer_name}
        </h3>
        <AdminReservationStatusPill status={r.status} />
      </div>
      <div className="flex items-center gap-2">
        <IconCalendar className="size-5" />
        {formatBerlinDayLabel(r.reservation_date)}
      </div>
      <div className="flex items-center gap-2">
        <IconClock className="size-5" />
        {r.reservation_time.slice(0, 5)}
        <IconUser className="ml-3 size-5" />
        {r.party_size} {r.party_size === 1 ? "guest" : "guests"}
      </div>
      {r.notes && (
        <div className="rounded-xl bg-amber-50 p-3 break-words text-amber-950">
          <strong className="block">Guest request</strong>
          {r.notes}
        </div>
      )}
      <a
        className="flex items-center gap-2 break-all text-admin-accent"
        href={"tel:" + r.customer_phone}
      >
        <IconPhone className="size-5 shrink-0" />
        {r.customer_phone}
      </a>
      {r.customer_email && (
        <a
          href={"mailto:" + r.customer_email}
          className="block break-all text-admin-accent"
        >
          {r.customer_email}
        </a>
      )}
      <label className="block font-medium">
        Staff note
        <textarea
          className="mt-1 block w-full rounded-lg border border-border-strong bg-surface p-2 text-base font-normal"
          placeholder="Only visible to the team"
          value={draft ?? r.admin_note ?? ""}
          maxLength={1000}
          disabled={saving}
          onChange={(e) => setDraft(e.target.value)}
        />
      </label>
      {dirty && (
        <AdminButton disabled={saving} onClick={() => void save()}>
          Save note
        </AdminButton>
      )}
      {error && (
        <p role="alert" className="text-status-danger-text">
          {error}
        </p>
      )}
      {decision ? (
        <div>
          <strong>{names[decision]} this reservation?</strong>
          <div className="mt-2 flex flex-wrap gap-2">
            <AdminButton disabled={saving} onClick={() => ask(undefined)}>
              Go back
            </AdminButton>
            <AdminButton
              disabled={saving}
              variant="danger"
              onClick={() => void save(decision)}
            >
              Yes, {names[decision].toLowerCase()}
            </AdminButton>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {transitions[r.status].map((s) => {
            const danger = s === "declined" || s === "cancelled";
            return (
              <AdminButton
                key={s}
                size="lg"
                className="min-h-11 flex-1"
                variant={danger ? "dangerSoft" : "primary"}
                disabled={saving}
                onClick={() => (danger ? ask(s) : void save(s))}
              >
                {names[s]}
              </AdminButton>
            );
          })}
        </div>
      )}
    </div>
  );
}
