"use client";

import Link from "next/link";
import type { PublicReservationSummary } from "@/lib/reservations/types";
import type {
  ReservationDateOption,
  ReservationTimeOption,
} from "@/lib/reservations/reservation-slots";

const ORDERING_TOUCH = "touch-manipulation";

export const RESERVATION_FIELD_CLASS =
  "mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-base text-stone-900 shadow-sm outline-none transition-[border-color,box-shadow] focus:border-red-900 focus:ring-2 focus:ring-red-900/20 sm:text-sm";

const RESERVATION_STEPPER_BTN =
  "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-stone-200 bg-stone-50 text-lg leading-none text-stone-800 transition-colors enabled:active:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-40";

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
}) {
  return (
    <div className="space-y-5 pb-2 text-sm">
      <label className="block">
        Personen *
        <div className="mt-1 flex h-12 w-full items-center justify-between gap-2 rounded-xl border border-stone-300 bg-white px-3 shadow-sm">
          <button
            type="button"
            disabled={partySize <= 1}
            onClick={() => setPartySize(Math.max(1, partySize - 1))}
            className={`${ORDERING_TOUCH} ${RESERVATION_STEPPER_BTN}`}
            aria-label="Weniger Personen"
          >
            −
          </button>
          <span className="flex min-w-0 flex-1 items-center justify-center gap-2 text-base font-medium tabular-nums text-stone-900">
            <IconPersonSmall />
            {partySize === 1 ? "1 Person" : `${partySize} Personen`}
          </span>
          <button
            type="button"
            disabled={partySize >= 20}
            onClick={() => setPartySize(Math.min(20, partySize + 1))}
            className={`${ORDERING_TOUCH} ${RESERVATION_STEPPER_BTN}`}
            aria-label="Mehr Personen"
          >
            +
          </button>
        </div>
        {fieldErrors.partySize ? (
          <p className="mt-1 text-xs font-medium text-red-800">{fieldErrors.partySize}</p>
        ) : null}
      </label>

      <label className="block">
        Datum *
        <select
          value={reservationDate}
          onChange={(e) => {
            setReservationDate(e.target.value);
            setReservationTime("");
          }}
          className={RESERVATION_FIELD_CLASS}
        >
          <option value="">Datum wählen</option>
          {dateOptions.map((d) => (
            <option key={d.value} value={d.value}>
              {d.label}
            </option>
          ))}
        </select>
        {fieldErrors.date ? (
          <p className="mt-1 text-xs font-medium text-red-800">{fieldErrors.date}</p>
        ) : null}
      </label>

      <label className="block">
        Uhrzeit *
        <select
          value={reservationTime}
          onChange={(e) => setReservationTime(e.target.value)}
          className={RESERVATION_FIELD_CLASS}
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
          <p className="mt-1 text-xs font-medium text-red-800">{fieldErrors.time}</p>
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
}) {
  return (
    <div className="space-y-3 pb-2 text-sm">
      <label className="block">
        Name *
        <input
          value={customerName}
          onChange={(e) => setCustomerName(e.target.value)}
          className={RESERVATION_FIELD_CLASS}
          autoComplete="name"
        />
        {fieldErrors.name ? (
          <p className="mt-1 text-xs font-medium text-red-800">{fieldErrors.name}</p>
        ) : null}
      </label>
      <label className="block">
        Telefon *
        <input
          value={customerPhone}
          onChange={(e) => setCustomerPhone(e.target.value)}
          className={RESERVATION_FIELD_CLASS}
          autoComplete="tel"
          inputMode="tel"
        />
        {fieldErrors.phone ? (
          <p className="mt-1 text-xs font-medium text-red-800">{fieldErrors.phone}</p>
        ) : null}
      </label>
      <label className="block">
        E-Mail (optional)
        <input
          type="email"
          value={customerEmail}
          onChange={(e) => setCustomerEmail(e.target.value)}
          className={RESERVATION_FIELD_CLASS}
          autoComplete="email"
        />
        {fieldErrors.email ? (
          <p className="mt-1 text-xs font-medium text-red-800">{fieldErrors.email}</p>
        ) : null}
      </label>
      <label className="block">
        Hinweis (optional)
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          className={RESERVATION_FIELD_CLASS}
          placeholder="z. B. Kinderstuhl, Fensterplatz"
        />
      </label>
      <label className="flex items-start gap-2 text-xs leading-relaxed text-stone-700">
        <input
          type="checkbox"
          checked={legalAccepted}
          onChange={(e) => setLegalAccepted(e.target.checked)}
          className="mt-0.5 shrink-0"
        />
        <span>
          Ich akzeptiere die{" "}
          <Link href="/agb" className="text-red-900 underline">
            AGB
          </Link>{" "}
          und die{" "}
          <Link href="/privacy" className="text-red-900 underline">
            Datenschutzerklärung
          </Link>
          .
        </span>
      </label>
      {fieldErrors.legal ? (
        <p className="text-sm font-medium text-red-800">{fieldErrors.legal}</p>
      ) : null}
      {submitError ? (
        <p className="text-sm font-medium text-red-800">{submitError}</p>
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
}: {
  reservation: PublicReservationSummary;
  restaurantName: string;
  addressLine: string;
  telHref: string | null;
  phone: string | null;
  onDone: () => void;
}) {
  const dateLabel = new Intl.DateTimeFormat("de-DE", {
    timeZone: "Europe/Berlin",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(`${reservation.reservationDate}T12:00:00`));

  return (
    <div className="space-y-4 pb-2 text-sm text-stone-800">
      <p className="text-base font-semibold text-stone-950">Anfrage eingegangen</p>
      <p>
        Vielen Dank, {reservation.customerName}. Wir prüfen deine Reservierung und melden uns
        bei Bedarf telefonisch.
      </p>
      <dl className="space-y-2 rounded-xl border border-stone-200 bg-white px-4 py-3">
        <div className="flex justify-between gap-3">
          <dt className="text-stone-600">Nummer</dt>
          <dd className="font-medium text-stone-950">{reservation.reservationNumber}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-stone-600">Datum</dt>
          <dd className="text-right font-medium">{dateLabel}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-stone-600">Uhrzeit</dt>
          <dd className="font-medium">{reservation.reservationTime.slice(0, 5)} Uhr</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-stone-600">Personen</dt>
          <dd className="font-medium">{reservation.partySize}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-stone-600">Status</dt>
          <dd className="font-medium">Anfrage eingegangen</dd>
        </div>
      </dl>
      <div className="text-stone-700">
        <p className="font-medium text-stone-900">{restaurantName}</p>
        {addressLine ? <p className="mt-1">{addressLine}</p> : null}
        {telHref && phone ? (
          <a href={telHref} className="mt-2 inline-block font-medium text-red-900 underline">
            {phone}
          </a>
        ) : null}
      </div>
      <button
        type="button"
        onClick={onDone}
        className={`${ORDERING_TOUCH} min-h-12 w-full rounded-full bg-red-900 px-4 py-3 text-sm font-semibold text-amber-50`}
      >
        Fertig
      </button>
    </div>
  );
}