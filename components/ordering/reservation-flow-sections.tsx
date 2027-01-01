"use client";

import { LegalConsentCheckbox } from "@/components/ordering/LegalConsentCheckbox";
import type { PublicReservationSummary } from "@/lib/reservations/types";
import {
  ORDERING_QTY_MINUS_BTN,
  ORDERING_QTY_PLUS_BTN,
  ORDERING_QTY_STEPPER_BASE,
} from "@/components/ordering/ordering-quantity-buttons";
import type {
  ReservationDateOption,
  ReservationTimeOption,
} from "@/lib/reservations/reservation-slots";
import { cn } from "@/lib/cn";

const ORDERING_TOUCH = "touch-manipulation";

export type ReservationFormTone = "light" | "dark";

export const RESERVATION_FIELD_CLASS =
  "mt-1 w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-base text-ink shadow-sm outline-none transition-[border-color,box-shadow] focus:border-brand-wine focus:ring-2 focus:ring-brand-wine/20 sm:text-sm";

const RESERVATION_FIELD_CLASS_ON_DARK = cn(
  "mt-1.5 w-full min-h-12 rounded-2xl border-2 border-brand-gold-border/55",
  "bg-brand-gold-soft/14 px-4 py-3 text-base font-medium text-brand-gold-soft",
  "shadow-[inset_0_1px_0_rgba(255,251,235,0.14)]",
  "outline-none transition-[border-color,box-shadow,background-color] duration-200",
  "focus:border-brand-gold focus:bg-brand-gold-soft/22 focus:ring-4 focus:ring-brand-gold-border/35",
  "disabled:cursor-not-allowed disabled:border-white/20 disabled:bg-black/20 disabled:text-stone-500",
  "placeholder:text-stone-400 sm:text-[0.9375rem]",
);

const RESERVATION_SELECT_CHEVRON_ON_DARK = cn(
  "appearance-none bg-[length:1.125rem_1.125rem] bg-[position:right_1rem_center] bg-no-repeat pr-12",
  "bg-[url('data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2218%22%20height%3D%2218%22%20fill%3D%22none%22%20stroke%3D%22%23fcd34d%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22m4%206%206%206%206-6%22%2F%3E%3C%2Fsvg%3E')]",
);

const RESERVATION_PARTY_SHELL_ON_DARK = cn(
  "mt-1.5 rounded-2xl border-2 border-brand-gold-border/55 bg-brand-gold-soft/14 px-4 py-3.5",
  "shadow-[inset_0_1px_0_rgba(255,251,235,0.14)]",
);

const RESERVATION_QTY_MINUS_ON_DARK = cn(
  ORDERING_QTY_STEPPER_BASE,
  "h-11 w-11 border-2 border-brand-gold-border/60 bg-brand-gold-soft/18 text-lg text-brand-gold-soft",
  "hover:border-brand-gold hover:bg-brand-gold-soft/28 active:bg-brand-gold-soft/22",
  "disabled:cursor-not-allowed disabled:border-white/15 disabled:bg-black/20 disabled:text-stone-500",
);

const RESERVATION_QTY_PLUS_ON_DARK = cn(
  ORDERING_QTY_STEPPER_BASE,
  "h-11 w-11 border-2 border-transparent bg-brand-wine text-lg text-brand-gold-soft shadow-sm",
  "hover:bg-brand-wine-hover active:bg-brand-wine-deep",
  "disabled:cursor-not-allowed disabled:border-transparent disabled:bg-black/25 disabled:text-stone-500",
);

export function reservationFieldClass(tone: ReservationFormTone = "light") {
  return tone === "dark" ? RESERVATION_FIELD_CLASS_ON_DARK : RESERVATION_FIELD_CLASS;
}

function reservationSelectClass(tone: ReservationFormTone) {
  return tone === "dark"
    ? cn(reservationFieldClass(tone), RESERVATION_SELECT_CHEVRON_ON_DARK)
    : reservationFieldClass(tone);
}

function reservationLabelClass(tone: ReservationFormTone) {
  return cn("block", tone === "dark" ? "text-sm font-semibold text-amber-100" : undefined);
}

function reservationErrorClass(tone: ReservationFormTone) {
  return tone === "dark"
    ? "mt-1 text-xs font-medium text-amber-200"
    : "mt-1 text-xs font-medium text-brand-wine";
}

function reservationLinkClass(tone: ReservationFormTone) {
  return tone === "dark"
    ? "text-amber-100 underline underline-offset-2"
    : "text-brand-wine underline";
}

function IconPersonSmall({ onDark = false }: { onDark?: boolean }) {
  return (
    <svg
      className={cn("h-4 w-4", onDark ? "text-luxury-gold" : "text-ink-muted")}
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
  const selectClass = reservationSelectClass(tone);
  const minusBtnClass = tone === "dark" ? RESERVATION_QTY_MINUS_ON_DARK : ORDERING_QTY_MINUS_BTN;
  const plusBtnClass = tone === "dark" ? RESERVATION_QTY_PLUS_ON_DARK : ORDERING_QTY_PLUS_BTN;
  const partyLabelClass =
    tone === "dark"
      ? "flex min-w-0 items-center gap-2 text-base font-semibold text-amber-100"
      : "flex min-w-0 items-center gap-2 text-base font-medium text-ink";
  const countClass =
    tone === "dark"
      ? "min-w-9 text-center text-lg font-semibold tabular-nums text-brand-gold-soft"
      : "min-w-7 text-center text-base font-semibold tabular-nums text-ink";

  return (
    <div className={cn("space-y-5 pb-2 text-sm", tone === "dark" && "text-stone-200")}>
      <div>
        <p className={reservationLabelClass(tone)}>Personen *</p>
        <div className={cn(tone === "dark" && RESERVATION_PARTY_SHELL_ON_DARK)}>
          <div className="flex items-center justify-between gap-4">
            <span className={partyLabelClass}>
              <IconPersonSmall onDark={tone === "dark"} />
              Personen
            </span>
            <div className="flex shrink-0 items-center gap-3.5">
              <button
                type="button"
                disabled={partySize <= 1}
                onClick={() => setPartySize(Math.max(1, partySize - 1))}
                className={minusBtnClass}
                aria-label="Weniger Personen"
              >
                −
              </button>
              <span className={countClass}>{partySize}</span>
              <button
                type="button"
                disabled={partySize >= 20}
                onClick={() => setPartySize(Math.min(20, partySize + 1))}
                className={plusBtnClass}
                aria-label="Mehr Personen"
              >
                +
              </button>
            </div>
          </div>
        </div>
        {fieldErrors.partySize ? (
          <p className={reservationErrorClass(tone)}>{fieldErrors.partySize}</p>
        ) : null}
      </div>

      <label className={reservationLabelClass(tone)}>
        Datum *
        <select
          value={reservationDate}
          onChange={(e) => {
            setReservationDate(e.target.value);
            setReservationTime("");
          }}
          className={selectClass}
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

      <label className={reservationLabelClass(tone)}>
        Uhrzeit *
        <select
          value={reservationTime}
          onChange={(e) => setReservationTime(e.target.value)}
          className={selectClass}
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
    <div
      className={cn(
        "space-y-3 pb-2 text-sm",
        tone === "dark" && "space-y-4 text-stone-200",
      )}
    >
      <label className={reservationLabelClass(tone)}>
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
      <label className={reservationLabelClass(tone)}>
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
      <label className={reservationLabelClass(tone)}>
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
      <label className={reservationLabelClass(tone)}>
        Hinweis (optional)
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          className={fieldClass}
          placeholder="z. B. Kinderstuhl, Fensterplatz"
        />
      </label>
      <LegalConsentCheckbox
        checked={legalAccepted}
        onChange={setLegalAccepted}
        tone={tone}
        linkClassName={reservationLinkClass(tone)}
        labelClassName={tone === "dark" ? "text-stone-200" : undefined}
        checkboxClassName={
          tone === "dark"
            ? "border-brand-gold-border/70 bg-brand-gold-soft/10 accent-brand-gold"
            : undefined
        }
      />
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
      ? "divide-y divide-luxury-gold/15 border-y border-luxury-gold/25 [&>div]:py-2"
      : "space-y-2 rounded-xl border border-border bg-surface px-4 py-3";
  const dtClass = tone === "dark" ? "text-stone-300" : "text-ink-muted";
  const ddClass = tone === "dark" ? "font-medium text-white" : "font-medium text-ink";

  return (
    <div
      className={cn(
        "space-y-4 pb-2 text-sm",
        tone === "dark" ? "text-stone-200" : "text-ink",
      )}
    >
      <header className={tone === "dark" ? "text-center" : undefined}>
        {tone === "dark" && (
          <svg
            aria-hidden="true"
            viewBox="0 0 40 40"
            fill="none"
            stroke="currentColor"
            className="mx-auto mb-2 size-10 text-luxury-gold"
          >
            <g strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M16 32H7a4 4 0 0 1-4-4V10a4 4 0 0 1 4-4h21a4 4 0 0 1 4 4v5M10 3v6M25 3v6M3 14h29" />
              <path d="M10 20h2m4 0h1m-7 6h2" />
              <circle cx="28" cy="28" r="9.5" fill="currentColor" fillOpacity=".12" />
              <path d="M28 23v5l3 2" />
            </g>
          </svg>
        )}
        <h3 className={tone === "dark" ? "font-serif text-2xl text-luxury-cream" : "text-base font-semibold text-ink"}>
          Anfrage eingegangen
        </h3>
        <p className="mt-2 [overflow-wrap:anywhere]">
          Vielen Dank, {reservation.customerName}. Wir prüfen deine Anfrage.
          Dein Tisch ist noch nicht bestätigt.
        </p>
      </header>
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
      </dl>
      <div className={tone === "dark" ? "text-center text-stone-300" : "text-ink-secondary"}>
        <p className={cn("font-medium", tone === "dark" ? "text-white" : "text-ink")}>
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