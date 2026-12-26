"use client";

import { useState, type FormEvent } from "react";
import {
  AdminButton,
  AdminField,
  AdminInput,
  AdminModal,
  AdminSelect,
  AdminTextarea,
} from "@/components/admin/ui";
import type { AdminReservationRow } from "@/lib/reservations/admin-reservations";

type AddReservationModalProps = {
  open: boolean;
  defaultDateYmd: string;
  onClose: () => void;
  onCreated: (reservation: AdminReservationRow) => void;
};

type FormState = {
  reservationDate: string;
  reservationTime: string;
  partySize: number;
  status: "confirmed" | "pending";
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  notes: string;
  adminNote: string;
};

function initialForm(defaultDateYmd: string): FormState {
  return {
    reservationDate: defaultDateYmd,
    reservationTime: "19:00",
    partySize: 2,
    status: "confirmed",
    customerName: "",
    customerPhone: "",
    customerEmail: "",
    notes: "",
    adminNote: "",
  };
}

export function AddReservationModal({
  open,
  defaultDateYmd,
  onClose,
  onCreated,
}: AddReservationModalProps) {
  const [saving, setSaving] = useState(false);

  return (
    <AdminModal
      open={open}
      title="Add reservation"
      description="Log a phone or walk-in table booking into the live schedule."
      onClose={onClose}
      size="md"
      footer={
        <div className="flex w-full justify-end gap-2">
          <AdminButton variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </AdminButton>
          <AdminButton
            type="submit"
            form="add-reservation-form"
            variant="primary"
            pending={saving}
          >
            Save reservation
          </AdminButton>
        </div>
      }
    >
      {open ? (
        <AddReservationFormBody
          key={defaultDateYmd}
          defaultDateYmd={defaultDateYmd}
          saving={saving}
          setSaving={setSaving}
          onCreated={onCreated}
        />
      ) : null}
    </AdminModal>
  );
}

function AddReservationFormBody({
  defaultDateYmd,
  saving,
  setSaving,
  onCreated,
}: {
  defaultDateYmd: string;
  saving: boolean;
  setSaving: (value: boolean) => void;
  onCreated: (reservation: AdminReservationRow) => void;
}) {
  const [form, setForm] = useState<FormState>(() => initialForm(defaultDateYmd));
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/admin/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reservationDate: form.reservationDate,
          reservationTime: form.reservationTime,
          partySize: form.partySize,
          status: form.status,
          customerName: form.customerName.trim(),
          customerPhone: form.customerPhone.trim(),
          customerEmail: form.customerEmail.trim() || null,
          notes: form.notes.trim() || null,
          adminNote: form.adminNote.trim() || null,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        reservation?: AdminReservationRow;
      };
      if (!res.ok || !json.reservation) {
        setError(json.error ?? "Could not save reservation.");
        return;
      }
      onCreated(json.reservation);
    } catch {
      setError("Network error while saving reservation.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      id="add-reservation-form"
      onSubmit={(e) => void handleSubmit(e)}
      className="space-y-4"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <AdminField label="Date" id="add-res-date">
          <AdminInput
            id="add-res-date"
            type="date"
            required
            className="min-w-0"
            value={form.reservationDate}
            disabled={saving}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, reservationDate: e.target.value }))
            }
          />
        </AdminField>
        <AdminField label="Time" id="add-res-time">
          <AdminInput
            id="add-res-time"
            type="time"
            required
            className="min-w-0"
            value={form.reservationTime}
            disabled={saving}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, reservationTime: e.target.value }))
            }
          />
        </AdminField>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <AdminField label="Guests" id="add-res-guests">
          <div className="flex items-center gap-2">
            <AdminButton
              variant="secondary"
              size="sm"
              className="h-9 w-9 shrink-0 px-0 text-base"
              aria-label="Decrease guests"
              disabled={saving || form.partySize <= 1}
              onClick={() =>
                setForm((prev) => ({
                  ...prev,
                  partySize: Math.max(1, prev.partySize - 1),
                }))
              }
            >
              −
            </AdminButton>
            <AdminInput
              id="add-res-guests"
              type="number"
              min={1}
              max={20}
              required
              disabled={saving}
              className="text-center admin-tabular"
              value={form.partySize}
              onChange={(e) => {
                const n = Number.parseInt(e.target.value, 10);
                if (Number.isFinite(n)) {
                  setForm((prev) => ({
                    ...prev,
                    partySize: Math.min(20, Math.max(1, n)),
                  }));
                }
              }}
            />
            <AdminButton
              variant="secondary"
              size="sm"
              className="h-9 w-9 shrink-0 px-0 text-base"
              aria-label="Increase guests"
              disabled={saving || form.partySize >= 20}
              onClick={() =>
                setForm((prev) => ({
                  ...prev,
                  partySize: Math.min(20, prev.partySize + 1),
                }))
              }
            >
              +
            </AdminButton>
          </div>
        </AdminField>

        <AdminField label="Initial status" id="add-res-status">
          <AdminSelect
            id="add-res-status"
            value={form.status}
            disabled={saving}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                status: e.target.value === "pending" ? "pending" : "confirmed",
              }))
            }
          >
            <option value="confirmed">Confirmed</option>
            <option value="pending">Pending (needs reply)</option>
          </AdminSelect>
        </AdminField>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <AdminField label="Guest name" id="add-res-name">
          <AdminInput
            id="add-res-name"
            type="text"
            required
            minLength={2}
            maxLength={120}
            disabled={saving}
            placeholder="e.g. Familie Becker"
            value={form.customerName}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, customerName: e.target.value }))
            }
          />
        </AdminField>
        <AdminField label="Phone" id="add-res-phone">
          <AdminInput
            id="add-res-phone"
            type="tel"
            required
            minLength={3}
            maxLength={40}
            disabled={saving}
            placeholder="+49 170 ..."
            value={form.customerPhone}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, customerPhone: e.target.value }))
            }
          />
        </AdminField>
      </div>

      <AdminField
        label="Email (optional)"
        id="add-res-email"
        hint="Used for 1-tap email confirmations."
      >
        <AdminInput
          id="add-res-email"
          type="email"
          disabled={saving}
          placeholder="guest@example.de"
          value={form.customerEmail}
          onChange={(e) =>
            setForm((prev) => ({ ...prev, customerEmail: e.target.value }))
          }
        />
      </AdminField>

      <AdminField label="Guest note (optional)" id="add-res-notes">
        <AdminTextarea
          id="add-res-notes"
          className="min-h-16"
          maxLength={1000}
          disabled={saving}
          placeholder="High chair, birthday, allergy, terrace request…"
          value={form.notes}
          onChange={(e) =>
            setForm((prev) => ({ ...prev, notes: e.target.value }))
          }
        />
      </AdminField>

      <AdminField label="Staff note / table (optional)" id="add-res-admin-note">
        <AdminInput
          id="add-res-admin-note"
          type="text"
          maxLength={1000}
          disabled={saving}
          placeholder="e.g. Table 5 · window seat"
          value={form.adminNote}
          onChange={(e) =>
            setForm((prev) => ({ ...prev, adminNote: e.target.value }))
          }
        />
      </AdminField>

      {error ? (
        <p
          role="alert"
          className="rounded-control border border-status-danger-border bg-status-danger-bg px-3 py-2 text-admin-body text-status-danger-text"
        >
          {error}
        </p>
      ) : null}
    </form>
  );
}
