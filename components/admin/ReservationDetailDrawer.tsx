"use client";

import { useState } from "react";
import { IconPhone, IconXMark } from "@/components/admin/icons";
import {
  AdminBadge,
  AdminButton,
  adminButtonClass,
  AdminField,
  AdminInput,
  AdminModal,
  AdminModalActions,
  AdminNoteBlock,
  AdminReservationStatusPill,
  AdminTextarea,
} from "@/components/admin/ui";
import {
  formatElapsedSince,
  formatOrderPlacedBerlin,
} from "@/lib/admin/order-time";
import {
  berlinTodayYmd,
  buildMailtoReplyUrl,
  buildWhatsAppReplyUrl,
  formatReservationDayLabel,
  formatReservationTimeHm,
  normalizeReservationDateYmd,
  type AdminReservationRow,
} from "@/lib/reservations/admin-reservations";
import type { ReservationStatus } from "@/lib/reservations/types";

export type ReservationPatchPayload = {
  status?: ReservationStatus;
  adminNote?: string | null;
  reservationDate?: string;
  reservationTime?: string;
  partySize?: number;
  notes?: string | null;
};

function IconChat(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.5}
      aria-hidden
      {...props}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M8.625 9.75a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm3.75 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm3.75 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0ZM2.25 12c0-4.97 4.365-9 9.75-9s9.75 4.03 9.75 9-4.365 9-9.75 9a10.97 10.97 0 0 1-4.187-.82L3 20.25l1.15-3.448A8.353 8.353 0 0 1 2.25 12Z"
      />
    </svg>
  );
}

function IconMail(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.5}
      aria-hidden
      {...props}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.916V6.75"
      />
    </svg>
  );
}

type ConfirmActionKind = "declined" | "cancelled";

export function ReservationDetailDrawer({
  reservation,
  restaurantName,
  nowMs,
  onClose,
  onPatch,
}: {
  reservation: AdminReservationRow | null;
  restaurantName: string;
  nowMs: number;
  onClose: () => void;
  onPatch: (id: string, body: ReservationPatchPayload) => Promise<boolean>;
}) {
  const [shown, setShown] = useState<AdminReservationRow | null>(reservation);
  const [trackedId, setTrackedId] = useState<string | null>(
    reservation?.id ?? null,
  );
  const [trackedAdminNote, setTrackedAdminNote] = useState<string | null>(
    reservation?.admin_note ?? null,
  );
  const [adminNoteDraft, setAdminNoteDraft] = useState(
    reservation?.admin_note ?? "",
  );
  const [noteSaving, setNoteSaving] = useState(false);
  const [noteSaved, setNoteSaved] = useState(false);
  const [statusBusy, setStatusBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editDate, setEditDate] = useState("");
  const [editTime, setEditTime] = useState("");
  const [editPartySize, setEditPartySize] = useState(2);
  const [editNotes, setEditNotes] = useState("");
  const [editSaving, setEditSaving] = useState(false);
  const [confirmAction, setConfirmAction] = useState<ConfirmActionKind | null>(
    null,
  );
  const [confirmReason, setConfirmReason] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);

  if (reservation && reservation !== shown) {
    setShown(reservation);
    if (reservation.id !== trackedId) {
      setTrackedId(reservation.id);
      setTrackedAdminNote(reservation.admin_note);
      setAdminNoteDraft(reservation.admin_note ?? "");
      setNoteSaved(false);
      setEditing(false);
      setConfirmAction(null);
      setConfirmReason("");
      setActionError(null);
    } else if (reservation.admin_note !== trackedAdminNote) {
      setTrackedAdminNote(reservation.admin_note);
      setAdminNoteDraft(reservation.admin_note ?? "");
    }
  }

  const active = reservation ?? shown;
  const open = reservation != null;
  const todayYmd = berlinTodayYmd(new Date(nowMs));

  const dayLabel = active
    ? formatReservationDayLabel(active.reservation_date, todayYmd)
    : "";
  const timeHm = active ? formatReservationTimeHm(active.reservation_time) : "";
  const noteDirty = active
    ? adminNoteDraft.trim() !== (active.admin_note ?? "").trim()
    : false;

  const replyKind: "confirmed" | "declined" =
    active?.status === "declined" || active?.status === "cancelled"
      ? "declined"
      : "confirmed";

  const waUrl = active
    ? buildWhatsAppReplyUrl(active, restaurantName, replyKind)
    : null;
  const mailUrl = active
    ? buildMailtoReplyUrl(active, restaurantName, replyKind)
    : null;

  const startEdit = () => {
    if (!active) return;
    setEditDate(normalizeReservationDateYmd(active.reservation_date));
    setEditTime(formatReservationTimeHm(active.reservation_time));
    setEditPartySize(active.party_size);
    setEditNotes(active.notes ?? "");
    setActionError(null);
    setEditing(true);
  };

  const saveEdit = async () => {
    if (!active) return;
    setEditSaving(true);
    setActionError(null);
    const ok = await onPatch(active.id, {
      reservationDate: editDate,
      reservationTime: editTime,
      partySize: editPartySize,
      notes: editNotes.trim() || null,
    });
    setEditSaving(false);
    if (ok) {
      setEditing(false);
    } else {
      setActionError("Could not update booking details. Check date and time.");
    }
  };

  const saveAdminNote = async () => {
    if (!active) return;
    setNoteSaving(true);
    setNoteSaved(false);
    setActionError(null);
    const ok = await onPatch(active.id, {
      adminNote: adminNoteDraft.trim() || null,
    });
    setNoteSaving(false);
    if (ok) {
      setNoteSaved(true);
      window.setTimeout(() => setNoteSaved(false), 1800);
    } else {
      setActionError("Could not save staff note.");
    }
  };

  const runStatus = async (
    nextStatus: ReservationStatus,
    extraAdminNote?: string,
  ) => {
    if (!active) return;
    setStatusBusy(true);
    setActionError(null);
    const payload: ReservationPatchPayload = { status: nextStatus };
    const trimmedReason = extraAdminNote?.trim();
    if (trimmedReason) {
      const existing = active.admin_note?.trim();
      payload.adminNote = existing
        ? `${existing}\n${trimmedReason}`
        : trimmedReason;
    }
    const ok = await onPatch(active.id, payload);
    setStatusBusy(false);
    if (!ok) {
      setActionError("Could not update reservation status.");
    } else {
      setConfirmAction(null);
      setConfirmReason("");
    }
  };

  const headerSlot = active ? (
    <div className="flex items-start justify-between gap-3 border-b border-border px-4 py-3.5 sm:px-5">
      <div className="min-w-0">
        <p className="truncate text-admin-caption font-semibold uppercase tracking-wide text-ink-muted admin-tabular">
          {active.reservation_number}
        </p>
        <p className="mt-0.5 text-lg font-semibold text-ink admin-tabular">
          {dayLabel} · {timeHm}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <AdminReservationStatusPill status={active.status} />
        <button
          type="button"
          onClick={onClose}
          aria-label="Close reservation details"
          className="inline-flex h-10 w-10 items-center justify-center rounded-control text-ink-muted transition hover:bg-surface-muted hover:text-ink admin-focus-ring"
        >
          <IconXMark className="h-5 w-5" />
        </button>
      </div>
    </div>
  ) : undefined;

  const footerSlot = active ? (
    <div className="flex w-full items-center gap-2">
      {active.status === "pending" ? (
        <>
          <AdminButton
            variant="dangerSoft"
            className="min-w-0 flex-1"
            disabled={statusBusy}
            onClick={() => {
              setConfirmReason("");
              setConfirmAction("declined");
            }}
          >
            Decline
          </AdminButton>
          <AdminButton
            variant="primary"
            className="min-w-0 flex-1"
            pending={statusBusy}
            onClick={() => void runStatus("confirmed")}
          >
            Accept
          </AdminButton>
        </>
      ) : null}
      {active.status === "confirmed" ? (
        <>
          <AdminButton
            variant="secondary"
            className="min-w-0 flex-1"
            disabled={statusBusy}
            onClick={() => {
              setConfirmReason("");
              setConfirmAction("cancelled");
            }}
          >
            Cancel
          </AdminButton>
          <AdminButton
            variant="primary"
            className="min-w-0 flex-1"
            pending={statusBusy}
            onClick={() => void runStatus("completed")}
          >
            Mark completed
          </AdminButton>
        </>
      ) : null}
      {active.status === "completed" ||
      active.status === "declined" ||
      active.status === "cancelled" ? (
        <AdminButton
          variant="secondary"
          className="w-full"
          pending={statusBusy}
          onClick={() => void runStatus("confirmed")}
        >
          Reopen as confirmed
        </AdminButton>
      ) : null}
    </div>
  ) : undefined;

  return (
    <>
      <AdminModal
        open={open}
        variant="drawer"
        size="md"
        title={active ? `${active.reservation_number} details` : "Reservation"}
        onClose={onClose}
        onExitComplete={() => setShown(null)}
        disableEscapeClose={confirmAction !== null}
        headerSlot={headerSlot}
        footer={footerSlot}
      >
        {active ? (
          <div className="space-y-5 px-4 py-4 sm:px-5">
            {actionError ? (
              <p
                role="alert"
                className="rounded-control border border-status-danger-border bg-status-danger-bg px-3 py-2 text-admin-body text-status-danger-text"
              >
                {actionError}
              </p>
            ) : null}

            {/* Booking summary / inline edit */}
            <section className="rounded-card border border-border bg-surface-subtle p-3.5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="text-admin-caption font-semibold uppercase tracking-wide text-ink-muted">
                  Booking summary
                </h3>
                {!editing ? (
                  <AdminButton variant="ghost" size="sm" onClick={startEdit}>
                    Edit booking
                  </AdminButton>
                ) : null}
              </div>

              {editing ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <AdminField label="Date" id="edit-res-date">
                      <AdminInput
                        id="edit-res-date"
                        type="date"
                        className="min-w-0"
                        value={editDate}
                        disabled={editSaving}
                        onChange={(e) => setEditDate(e.target.value)}
                      />
                    </AdminField>
                    <AdminField label="Time" id="edit-res-time">
                      <AdminInput
                        id="edit-res-time"
                        type="time"
                        className="min-w-0"
                        value={editTime}
                        disabled={editSaving}
                        onChange={(e) => setEditTime(e.target.value)}
                      />
                    </AdminField>
                  </div>
                  <AdminField label="Guests" id="edit-res-guests">
                    <div className="flex items-center gap-2">
                      <AdminButton
                        variant="secondary"
                        size="sm"
                        className="h-9 w-9 shrink-0 px-0 text-base"
                        disabled={editSaving || editPartySize <= 1}
                        onClick={() =>
                          setEditPartySize((n) => Math.max(1, n - 1))
                        }
                      >
                        −
                      </AdminButton>
                      <AdminInput
                        id="edit-res-guests"
                        type="number"
                        min={1}
                        max={20}
                        value={editPartySize}
                        disabled={editSaving}
                        className="text-center admin-tabular"
                        onChange={(e) => {
                          const n = Number.parseInt(e.target.value, 10);
                          if (Number.isFinite(n)) {
                            setEditPartySize(Math.min(20, Math.max(1, n)));
                          }
                        }}
                      />
                      <AdminButton
                        variant="secondary"
                        size="sm"
                        className="h-9 w-9 shrink-0 px-0 text-base"
                        disabled={editSaving || editPartySize >= 20}
                        onClick={() =>
                          setEditPartySize((n) => Math.min(20, n + 1))
                        }
                      >
                        +
                      </AdminButton>
                    </div>
                  </AdminField>
                  <AdminField label="Guest note" id="edit-res-notes">
                    <AdminTextarea
                      id="edit-res-notes"
                      className="min-h-16"
                      value={editNotes}
                      disabled={editSaving}
                      onChange={(e) => setEditNotes(e.target.value)}
                    />
                  </AdminField>
                  <div className="flex justify-end gap-2 pt-1">
                    <AdminButton
                      variant="secondary"
                      size="sm"
                      disabled={editSaving}
                      onClick={() => setEditing(false)}
                    >
                      Cancel
                    </AdminButton>
                    <AdminButton
                      variant="primary"
                      size="sm"
                      pending={editSaving}
                      onClick={() => void saveEdit()}
                    >
                      Save changes
                    </AdminButton>
                  </div>
                </div>
              ) : (
                <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-admin-body">
                  <div className="min-w-0">
                    <dt className="text-admin-caption font-medium text-ink-muted">
                      Date
                    </dt>
                    <dd className="mt-0.5 break-words font-semibold text-ink admin-tabular">
                      {dayLabel}
                    </dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-admin-caption font-medium text-ink-muted">
                      Time
                    </dt>
                    <dd className="mt-0.5 font-semibold text-ink admin-tabular">
                      {timeHm}
                    </dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-admin-caption font-medium text-ink-muted">
                      Guests
                    </dt>
                    <dd className="mt-0.5">
                      <AdminBadge variant="neutral" className="admin-tabular">
                        {active.party_size}{" "}
                        {active.party_size === 1 ? "guest" : "guests"}
                      </AdminBadge>
                    </dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-admin-caption font-medium text-ink-muted">
                      Received
                    </dt>
                    <dd className="mt-0.5 font-medium text-ink admin-tabular">
                      {formatElapsedSince(active.created_at, nowMs)}
                      <span className="block text-admin-caption font-normal text-ink-muted">
                        {formatOrderPlacedBerlin(active.created_at)}
                      </span>
                    </dd>
                  </div>
                </dl>
              )}
            </section>

            {/* Guest & 1-tap reply */}
            <section className="space-y-3 border-t border-border pt-4">
              <div className="min-w-0">
                <h3 className="text-admin-caption font-semibold uppercase tracking-wide text-ink-muted">
                  Guest contact
                </h3>
                <p className="mt-1.5 break-words text-base font-semibold text-ink">
                  {active.customer_name}
                </p>
                <p className="mt-0.5 break-all text-admin-body text-ink-secondary admin-tabular">
                  {active.customer_phone}
                </p>
                {active.customer_email ? (
                  <p className="mt-0.5 break-all text-admin-body text-ink-secondary">
                    {active.customer_email}
                  </p>
                ) : null}
              </div>

              <div className="rounded-control border border-border bg-surface-muted/60 p-3">
                <p className="mb-2 text-admin-caption text-ink-muted">
                  Updating status does not auto-notify guests — send a quick
                  reply:
                </p>
                <div className="flex flex-wrap gap-2">
                  <a
                    href={`tel:${active.customer_phone}`}
                    className={adminButtonClass("secondary", "sm")}
                  >
                    <IconPhone className="h-4 w-4 shrink-0" />
                    Call
                  </a>
                  {waUrl ? (
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={adminButtonClass("secondary", "sm")}
                    >
                      <IconChat className="h-4 w-4 shrink-0 text-status-success-text" />
                      {replyKind === "declined"
                        ? "WhatsApp decline"
                        : "WhatsApp confirm"}
                    </a>
                  ) : null}
                  {mailUrl ? (
                    <a
                      href={mailUrl}
                      className={adminButtonClass("secondary", "sm")}
                    >
                      <IconMail className="h-4 w-4 shrink-0 text-admin-accent" />
                      Email
                    </a>
                  ) : null}
                </div>
              </div>
            </section>

            {/* Guest note */}
            {active.notes ? (
              <section className="border-t border-border pt-4">
                <h3 className="mb-2 text-admin-caption font-semibold uppercase tracking-wide text-ink-muted">
                  Guest note
                </h3>
                <AdminNoteBlock>
                  <span className="break-words">{active.notes}</span>
                </AdminNoteBlock>
              </section>
            ) : null}

            {/* Staff note / table */}
            <section className="space-y-2 border-t border-border pt-4">
              <AdminField
                label="Staff note / table"
                id="res-admin-note"
                hint="Internal only — visible on the schedule row."
              >
                <AdminTextarea
                  id="res-admin-note"
                  className="min-h-20"
                  maxLength={1000}
                  value={adminNoteDraft}
                  disabled={noteSaving}
                  onChange={(e) => {
                    setAdminNoteDraft(e.target.value);
                    setNoteSaved(false);
                  }}
                  placeholder="e.g. Table 4, high chair, confirmed by phone"
                />
              </AdminField>
              <div className="flex items-center justify-end gap-3">
                {noteSaved ? (
                  <span className="text-admin-caption font-medium text-status-success-text">
                    Saved
                  </span>
                ) : null}
                <AdminButton
                  variant="secondary"
                  size="sm"
                  pending={noteSaving}
                  disabled={!noteDirty}
                  onClick={() => void saveAdminNote()}
                >
                  Save note
                </AdminButton>
              </div>
            </section>
          </div>
        ) : null}
      </AdminModal>

      <AdminModal
        open={confirmAction !== null}
        layer="stacked"
        title={
          confirmAction === "declined"
            ? "Decline reservation?"
            : "Cancel reservation?"
        }
        description={
          active
            ? `${active.customer_name} · ${dayLabel} at ${timeHm} (${active.party_size} guests)`
            : undefined
        }
        onClose={() => {
          setConfirmAction(null);
          setConfirmReason("");
        }}
        footer={
          <AdminModalActions
            onCancel={() => {
              setConfirmAction(null);
              setConfirmReason("");
            }}
            onConfirm={() => {
              if (!confirmAction) return;
              void runStatus(confirmAction, confirmReason);
            }}
            confirmLabel={
              confirmAction === "declined"
                ? "Decline booking"
                : "Cancel booking"
            }
            confirmVariant="danger"
            confirmDisabled={statusBusy}
          />
        }
      >
        <AdminField
          label="Reason / internal note (optional)"
          id="res-drawer-confirm-reason"
        >
          <AdminTextarea
            id="res-drawer-confirm-reason"
            className="min-h-20"
            maxLength={500}
            value={confirmReason}
            onChange={(e) => setConfirmReason(e.target.value)}
            placeholder="e.g. Fully booked at 19:30, guest asked to call back."
          />
        </AdminField>
      </AdminModal>
    </>
  );
}
