"use client";

import Link from "next/link";
import type { PublicReservationSummary } from "@/lib/reservations/types";
import {
  ORDERING_QTY_MINUS_BTN,
  ORDERING_QTY_PLUS_BTN,
} from "@/components/ordering/ordering-quantity-buttons";
import type {
  ReservationDateOption,
  ReservationTimeOption,
} from "@/lib/reservations/reservation-slots";
import { cn } from "@/lib/cn";

const ORDERING_TOUCH = "touch-manipulation";

export type ReservationFormTone = "light" | "dark";

export const RESERVATION_FIELD_CLASS =
  "mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-base text-stone-900 shadow-sm outline-none transition-[border-color,box-shadow] focus:border-red-900 focus:ring-2 focus:ring-red-900/20 sm:text-sm";

const RESERVATION_FIELD_CLASS_ON_DARK =
  "mt-1 w-full rounded-xl border border-white/20 bg-black/30 px-3 py-2 text-base text-white shadow-sm outline-none transition-[border-color,box-shadow] focus:border-amber-200 focus:ring-2 focus:ring-amber-200/25 sm:text-sm";

export function reservationFieldClass(tone: ReservationFormTone = "light") {
  return tone === "dark" ? RESERVATION_FIELD_CLASS_ON_DARK : RESERVATION_FIELD_CLASS;
}

function reservationErrorClass(tone: ReservationFormTone) {
  return tone === "dark"
    ? "mt-1 text-xs font-medium text-amber-200"
    : "mt-1 text-xs font-medium text-red-800";
}

function reservationLinkClass(tone: ReservationFormTone) {
  return tone === "dark"
    ? "text-amber-100 underline underline-offset-2"
    : "text-red-900 underline";
}

function IconPersonSmall() {
  return (
    <svg
      className="h-4 w-4 text-stone-500"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden
    >
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5.5 20c.7-3.2 3.3-5 6.5-5s5.8 1.8 6.5 5" strokeLinecap="round" />
    </svg>
  );
}

export function ReservationStepDateTime({
  partySize,
  setPartySize,
  reservationDate,
  setReservationDate,
  reservationTime,
  setReservationTime,
  dateOptions,
  timeOptions,
  fieldErrors,
  tone = "light",
}: {
  partySize: number;
  setPartySize: (n: number) => void;
  reservationDate: string;
  setReservationDate: (v: string) => void;
  reservationTime: string;
  setReservationTime: (v: string) => void;
  dateOptions: ReservationDateOption[];
  timeOptions: ReservationTimeOption[];
  fieldErrors: Record<string, string>;
  tone?: ReservationFormTone;
}) {
  const fieldClass = reservationFieldClass(tone);
  const partyLabelClass =
    tone === "dark"
      ? "flex min-w-0 items-center gap-2 text-base font-medium text-white"
      : "flex min-w-0 items-center gap-2 text-base font-medium text-stone-900";
  const countClass =
    tone === "dark"
      ? "min-w-7 text-center text-base font-semibold tabular-nums text-white"
      : "min-w-7 text-center text-base font-semibold tabular-nums text-stone-900";

  return (
    <div className={cn("space-y-5 pb-2 text-sm", tone === "dark" && "text-stone-200")}>
      <div>
        <div className="flex items-center justify-between gap-4 py-1">
          <span className={partyLabelClass}>
            <IconPersonSmall />
            Personen
          </span>
          <div className="flex shrink-0 items-center gap-3">
            <button
              type="button"
              disabled={partySize <= 1}
              onClick={() => setPartySize(Math.max(1, partySize - 1))}
              className={ORDERING_QTY_MINUS_BTN}
              aria-label="Weniger Personen"
            >
              −
            </button>
            <span className={countClass}>{partySize}</span>
            <button
              type="button"
              disabled={partySize >= 20}
              onClick={() => setPartySize(Math.min(20, partySize + 1))}
              className={ORDERING_QTY_PLUS_BTN}
              aria-label="Mehr Personen"
            >
              +
            </button>
          </div>
        </div>
        {fieldErrors.partySize ? (
          <p className={reservationErrorClass(tone)}>{fieldErrors.partySize}</p>
        ) : null}
      </div>

      <label className="block">
        Datum *
        <select
          value={reservationDate}
          onChange={(e) => {
            setReservationDate(e.target.value);
            setReservationTime("");
          }}
          className={fieldClass}
        >
          <option value="">Datum wählen</option>
          {dateOptions.map((d) => (
            <option key={d.value} value={d.value}>
              {d.label}
            </option>
          ))}
        </select>
        {fieldErrors.date ? (
          <p className={reservationErrorClass(tone)}>{fieldErrors.date}</p>
        ) : null}
      </label>

      <label className="block">
        Uhrzeit *
        <select
          value={reservationTime}
          onChange={(e) => setReservationTime(e.target.value)}
          className={fieldClass}
          disabled={!reservationDate}
        >
          <option value="">
            {reservationDate ? "Uhrzeit wählen" : "Zuerst Datum wählen"}
          </option>
          {timeOptions.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
        {fieldErrors.time ? (
          <p className={reservationErrorClass(tone)}>{fieldErrors.time}</p>
        ) : null}
      </label>
    </div>
  );
}

export function ReservationStepContact({
  customerName,
  setCustomerName,
  customerPhone,
  setCustomerPhone,
  customerEmail,
  setCustomerEmail,
  notes,
  setNotes,
  legalAccepted,
  setLegalAccepted,
  fieldErrors,
  submitError,
  tone = "light",
}: {
  customerName: string;
  setCustomerName: (v: string) => void;
  customerPhone: string;
  setCustomerPhone: (v: string) => void;
  customerEmail: string;
  setCustomerEmail: (v: string) => void;
  notes: string;
  setNotes: (v: string) => void;
  legalAccepted: boolean;
  setLegalAccepted: (v: boolean) => void;
  fieldErrors: Record<string, string>;
  submitError: string | null;
  tone?: ReservationFormTone;
}) {
  const fieldClass = reservationFieldClass(tone);

  return (
    <div className={cn("space-y-3 pb-2 text-sm", tone === "dark" && "text-stone-200")}>
      <label className="block">
        Name *
        <input
          value={customerName}
          onChange={(e) => setCustomerName(e.target.value)}
          className={fieldClass}
          autoComplete="name"
        />
        {fieldErrors.name ? (
          <p className={reservationErrorClass(tone)}>{fieldErrors.name}</p>
        ) : null}
      </label>
      <label className="block">
        Telefon *
        <input
          value={customerPhone}
          onChange={(e) => setCustomerPhone(e.target.value)}
          className={fieldClass}
          autoComplete="tel"
          inputMode="tel"
        />
        {fieldErrors.phone ? (
          <p className={reservationErrorClass(tone)}>{fieldErrors.phone}</p>
        ) : null}
      </label>
      <label className="block">
        E-Mail (optional)
        <input
          type="email"
          value={customerEmail}
          onChange={(e) => setCustomerEmail(e.target.value)}
          className={fieldClass}
          autoComplete="email"
        />
        {fieldErrors.email ? (
          <p className={reservationErrorClass(tone)}>{fieldErrors.email}</p>
        ) : null}
      </label>
      <label className="block">
        Hinweis (optional)
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          className={fieldClass}
          placeholder="z. B. Kinderstuhl, Fensterplatz"
        />
      </label>
      <label
        className={cn(
          "flex items-start gap-2 text-xs leading-relaxed",
          tone === "dark" ? "text-stone-200" : "text-stone-700",
        )}
      >
        <input
          type="checkbox"
          checked={legalAccepted}
          onChange={(e) => setLegalAccepted(e.target.checked)}
          className="mt-0.5 shrink-0"
        />
        <span>
          Ich akzeptiere die{" "}
          <Link href="/agb" className={reservationLinkClass(tone)}>
            AGB
          </Link>{" "}
          und die{" "}
          <Link href="/privacy" className={reservationLinkClass(tone)}>
            Datenschutzerklärung
          </Link>
          .
        </span>
      </label>
      {fieldErrors.legal ? (
        <p className={reservationErrorClass(tone)}>{fieldErrors.legal}</p>
      ) : null}
      {submitError ? (
        <p className={reservationErrorClass(tone)}>{submitError}</p>
      ) : null}
    </div>
  );
}

export function ReservationStepConfirm({
  reservation,
  restaurantName,
  addressLine,
  telHref,
  phone,
  onDone,
  tone = "light",
}: {
  reservation: PublicReservationSummary;
  restaurantName: string;
  addressLine: string;
  telHref: string | null;
  phone: string | null;
  onDone: () => void;
  tone?: ReservationFormTone;
}) {
  const dateLabel = new Intl.DateTimeFormat("de-DE", {
    timeZone: "Europe/Berlin",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(`${reservation.reservationDate}T12:00:00`));

  const summaryClass =
    tone === "dark"
      ? "space-y-2 rounded-xl border border-white/15 bg-black/25 px-4 py-3"
      : "space-y-2 rounded-xl border border-stone-200 bg-white px-4 py-3";
  const dtClass = tone === "dark" ? "text-stone-300" : "text-stone-600";
  const ddClass = tone === "dark" ? "font-medium text-white" : "font-medium text-stone-950";

  return (
    <div
      className={cn(
        "space-y-4 pb-2 text-sm",
        tone === "dark" ? "text-stone-200" : "text-stone-800",
      )}
    >
      <p className={cn("text-base font-semibold", tone === "dark" ? "text-white" : "text-stone-950")}>
        Anfrage eingegangen
      </p>
      <p>
        Vielen Dank, {reservation.customerName}. Wir prüfen deine Reservierung und melden uns
        bei Bedarf telefonisch.
      </p>
      <dl className={summaryClass}>
        <div className="flex justify-between gap-3">
          <dt className={dtClass}>Nummer</dt>
          <dd className={ddClass}>{reservation.reservationNumber}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className={dtClass}>Datum</dt>
          <dd className={cn("text-right font-medium", tone === "dark" && "text-white")}>
            {dateLabel}
          </dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className={dtClass}>Uhrzeit</dt>
          <dd className={ddClass}>{reservation.reservationTime.slice(0, 5)} Uhr</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className={dtClass}>Personen</dt>
          <dd className={ddClass}>{reservation.partySize}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className={dtClass}>Status</dt>
          <dd className={ddClass}>Anfrage eingegangen</dd>
        </div>
      </dl>
      <div className={tone === "dark" ? "text-stone-200" : "text-stone-700"}>
        <p className={cn("font-medium", tone === "dark" ? "text-white" : "text-stone-900")}>
          {restaurantName}
        </p>
        {addressLine ? <p className="mt-1">{addressLine}</p> : null}
        {telHref && phone ? (
          <a
            href={telHref}
            className={cn("mt-2 inline-block font-medium underline", reservationLinkClass(tone))}
          >
            {phone}
          </a>
        ) : null}
      </div>
      <button
        type="button"
        onClick={onDone}
        className={`${ORDERING_TOUCH} min-h-12 w-full rounded-full bg-brand-wine px-4 py-3 text-sm font-semibold text-brand-gold-soft`}
      >
        Fertig
      </button>
    </div>
  );
}