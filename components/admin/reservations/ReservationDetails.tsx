"use client";
import { useState, type ReactNode } from "react";
import { AdminButton } from "../ui/AdminButton";
import { AdminReservationStatusPill } from "../ui/AdminStatusPill";
import { IconClock, IconPhone, IconUser, IconCalendar } from "../icons";
import { transitions } from "@/lib/reservations/board";
import {
  reservationStatusLabel,
  type AdminReservationRow,
} from "@/lib/reservations/admin-reservations";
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
  renderSheet,
}: {
  row: AdminReservationRow;
  saving: boolean;
  renderSheet?: (body: ReactNode, footer: ReactNode) => ReactNode;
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
  const body = (
    <div
      className="space-y-4 text-sm"
      onFocus={onReview}
      onPointerDown={onReview}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-xl font-semibold tracking-tight [overflow-wrap:anywhere]">
            {r.customer_name}
          </h3>
          <p className="mt-1 break-all text-xs text-ink-muted">
            {r.reservation_number}
          </p>
        </div>
        <AdminReservationStatusPill status={r.status} />
      </div>
      <dl className="grid grid-cols-[1.65fr_1fr_1fr] divide-x divide-border rounded-xl border border-border bg-surface py-3 text-center tabular-nums">
        {(
          [
            ["Date", IconCalendar, formatBerlinDayLabel(r.reservation_date)],
            ["Time", IconClock, r.reservation_time.slice(0, 5)],
            ["Guests", IconUser, r.party_size],
          ] as const
        ).map(([label, Icon, value]) => (
          <div key={label}>
            <dt className="flex items-center justify-center gap-1 text-xs text-ink-muted">
              <Icon className="size-4" />
              {label}
            </dt>
            <dd className="mt-1 font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      {r.notes && (
        <div className="rounded-xl bg-amber-50 p-3 whitespace-pre-wrap [overflow-wrap:anywhere] text-amber-950">
          <strong className="mb-1 block">Guest request</strong>
          {r.notes}
        </div>
      )}
      <div className="divide-y divide-border rounded-xl border border-border bg-surface px-3 text-admin-accent">
        <a
          className="admin-focus-ring flex min-h-11 items-center gap-3 py-2 font-medium [overflow-wrap:anywhere]"
          href={"tel:" + r.customer_phone}
        >
          <IconPhone className="size-4 shrink-0" />
          {r.customer_phone}
        </a>
        {r.customer_email && (
          <a
            className="admin-focus-ring flex min-h-11 items-center gap-3 py-2 [overflow-wrap:anywhere]"
            href={"mailto:" + r.customer_email}
          >
            <svg
              className="size-4 shrink-0"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <rect x="2" y="4" width="20" height="16" rx="3" />
              <path d="m3 6 9 7 9-7" />
            </svg>
            {r.customer_email}
          </a>
        )}
      </div>
      <label className="block font-semibold">
        Staff note
        <textarea
          rows={2}
          className="admin-focus-ring mt-2 block w-full resize-y rounded-xl border border-border bg-surface px-3 py-2 text-base font-normal"
          placeholder="Only visible to the team"
          value={draft ?? r.admin_note ?? ""}
          maxLength={1000}
          disabled={saving}
          onChange={(e) => setDraft(e.target.value)}
        />
      </label>
      {dirty && (
        <AdminButton
          className="min-h-11 w-full"
          disabled={saving}
          onClick={() => void save()}
        >
          Save note
        </AdminButton>
      )}
      {!!r.changes?.length && (
        <details className="border-t border-border pt-3">
          <summary className="cursor-pointer font-semibold">
            Status changes ({r.changes.length})
          </summary>
          {r.changes.map((change) => (
            <div
              key={change.at + change.to}
              className="mt-3 text-xs text-ink-muted"
            >
              <strong className="block text-ink">
                {reservationStatusLabel(change.from)} →{" "}
                {reservationStatusLabel(change.to)}
              </strong>
              {new Date(change.at).toLocaleString("en-GB", {
                dateStyle: "medium",
                timeStyle: "short",
                timeZone: "Europe/Berlin",
              })}{" "}
              · <span className="break-all">{change.by}</span>
            </div>
          ))}
        </details>
      )}
      {error && (
        <p role="alert" className="text-status-danger-text">
          {error}
        </p>
      )}
    </div>
  );
  const actions = transitions[r.status].length ? (
    <div className="w-full text-sm" onFocus={onReview} onPointerDown={onReview}>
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
          {[...transitions[r.status]].reverse().map((s) => {
            const danger = s === "declined" || s === "cancelled";
            return (
              <AdminButton
                key={s}
                size="lg"
                className={
                  danger
                    ? "min-h-11 flex-1 text-admin-accent"
                    : "min-h-11 flex-[1.4]"
                }
                variant={danger ? "secondary" : "primary"}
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
  ) : null;
  if (renderSheet) return renderSheet(body, actions);
  return (
    <div className="space-y-4">
      {body}
      {actions}
    </div>
  );
}
