"use client";

import { LegalConsentCheckbox } from "@/components/ordering/LegalConsentCheckbox";
import { useReservationCheckout } from "@/components/ordering/use-reservation-checkout";
import { ReservationStepConfirm } from "@/components/ordering/reservation-flow-sections";
import type { OrderingReservationRestaurant } from "@/lib/data/ordering-storefront";
import type { HoursRow } from "@/lib/ordering/hours";
import {
  captureInlineReservationScrollAnchor,
  restoreInlineReservationScrollAnchor,
  scheduleInlineReservationScrollRestore,
} from "@/lib/public/inline-reservation-scroll";
import { LuxurySectionEyebrow } from "@/components/public/luxury/LuxurySectionEyebrow";
import { RESERVATION_FORM_ID } from "@/lib/public/reservation-request";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

const ORDERING_TOUCH = "touch-manipulation";

const SELECT_CHEVRON = cn(
  "appearance-none bg-[length:0.875rem_0.875rem] bg-[position:right_0.125rem_center] bg-no-repeat pr-6",
  "bg-[url('data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2214%22%20height%3D%2214%22%20fill%3D%22none%22%20stroke%3D%22%23e8c58e%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22m2%205%206%206%206-6%22%2F%3E%3C%2Fsvg%3E')]",
);

const UNDERLINE_CONTROL = cn(
  "w-full min-h-11 border-0 border-b border-luxury-gold/55 bg-transparent pb-2.5 pt-2",
  "font-serif text-base text-luxury-cream placeholder:text-stone-400/85 sm:text-sm",
  "outline-none transition-colors focus:border-luxury-gold",
);

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1.5 text-xs font-medium text-amber-200">{message}</p>;
}

function FieldLabel({
  htmlFor,
  children,
}: {
  htmlFor: string;
  children: ReactNode;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="mb-2 block font-luxury-sans text-[0.68rem] font-medium tracking-[0.2em] text-luxury-gold/95 uppercase"
    >
      {children}
    </label>
  );
}

export function PublicInlineReservationForm({
  hours,
  slotIntervalMinutes,
  restaurant,
  telHref,
  customerName,
  setCustomerName,
  customerPhone,
  setCustomerPhone,
  customerEmail,
  setCustomerEmail,
  className,
  embedded = true,
  onRequestClose,
  confirmationRef,
}: {
  hours: HoursRow[];
  slotIntervalMinutes: number;
  restaurant: OrderingReservationRestaurant;
  telHref: string | null;
  customerName: string;
  setCustomerName: (v: string) => void;
  customerPhone: string;
  setCustomerPhone: (v: string) => void;
  customerEmail: string;
  setCustomerEmail: (v: string) => void;
  className?: string;
  /** When false (modal), skip inline page scroll anchoring. */
  embedded?: boolean;
  onRequestClose?: () => void;
  confirmationRef?: (node: HTMLDivElement | null) => void;
}) {
  const inlineScrollAnchorRef = useRef<ReturnType<
    typeof captureInlineReservationScrollAnchor
  > | null>(null);

  const checkout = useReservationCheckout({
    hours,
    slotIntervalMinutes,
    restaurant,
    customerName,
    customerPhone,
    customerEmail,
    initializeOnMount: true,
    inlineScrollAnchorRef: embedded ? inlineScrollAnchorRef : undefined,
  });

  const {
    fieldErrors,
    legalAccepted,
    setLegalAccepted,
    partySize,
    setPartySize,
    reservationDate,
    setReservationDate,
    reservationTime,
    setReservationTime,
    reservationNotes,
    setReservationNotes,
    reservationSubmitting,
    reservationError,
    reservationResult,
    reservationDateOptions,
    reservationTimeOptions,
    handleCombinedSubmit,
    resetForm,
    restaurantAddressLine,
  } = checkout;

  const [confirmPanelMinHeight, setConfirmPanelMinHeight] = useState<
    number | null
  >(null);

  const rememberScrollAnchor = useCallback(() => {
    if (reservationSubmitting || reservationResult) return;
    inlineScrollAnchorRef.current = captureInlineReservationScrollAnchor();
  }, [reservationSubmitting, reservationResult]);

  useEffect(() => {
    if (!embedded) return;
    let timer: number | undefined;
    const onScroll = () => {
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(() => rememberScrollAnchor(), 80);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    rememberScrollAnchor();
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (timer) window.clearTimeout(timer);
    };
  }, [embedded, rememberScrollAnchor]);

  useEffect(() => {
    if (!embedded || !reservationResult) return;
    const anchor = inlineScrollAnchorRef.current;
    if (!anchor) return;
    const restore = () => restoreInlineReservationScrollAnchor(anchor);
    restore();
    const timers = [0, 50, 150, 400, 700].map((ms) => window.setTimeout(restore, ms));
    const stopId = window.setTimeout(() => {
      inlineScrollAnchorRef.current = null;
    }, 900);
    return () => {
      for (const id of timers) window.clearTimeout(id);
      window.clearTimeout(stopId);
    };
  }, [embedded, reservationResult]);

  useEffect(() => {
    if (!reservationError) return;
    inlineScrollAnchorRef.current = null;
  }, [reservationError]);

  const panelClass = cn(
    "scroll-mt-header [overflow-anchor:none] outline-none text-luxury-cream",
    embedded
      ? "rounded-[22px] border border-luxury-gold/35 bg-[rgba(28,18,12,0.55)] shadow-[0_28px_64px_rgba(0,0,0,0.32)] backdrop-blur-[4px] ring-1 ring-luxury-gold/15 focus-visible:ring-2 focus-visible:ring-luxury-gold/50 sm:rounded-[26px]"
      : "rounded-none border-0 bg-transparent shadow-none ring-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-luxury-gold",
    className,
  );

  if (reservationResult) {
    return (
      <div
        ref={confirmationRef}
        data-reservation-confirmation=""
        role="region"
        aria-label="Anfrage eingegangen"
        id={RESERVATION_FORM_ID}
        tabIndex={-1}
        className={cn(
          panelClass,
          embedded ? "px-6 py-10 sm:px-10 sm:py-12" : "px-0 py-2 sm:py-4",
        )}
        style={
          confirmPanelMinHeight
            ? { minHeight: confirmPanelMinHeight }
            : undefined
        }
      >
        <ReservationStepConfirm
          reservation={reservationResult}
          restaurantName={restaurant.name}
          addressLine={restaurantAddressLine}
          telHref={telHref}
          phone={restaurant.phone}
          onDone={() => {
            if (onRequestClose) {
              onRequestClose();
              return;
            }
            setConfirmPanelMinHeight(null);
            resetForm();
          }}
          tone="dark"
        />
      </div>
    );
  }

  return (
    <form
      id={RESERVATION_FORM_ID}
      tabIndex={-1}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (embedded) {
          setConfirmPanelMinHeight(event.currentTarget.offsetHeight);
          if (!inlineScrollAnchorRef.current) rememberScrollAnchor();
          const anchor = inlineScrollAnchorRef.current;
          if (anchor) scheduleInlineReservationScrollRestore(anchor);
        }
        handleCombinedSubmit();
      }}
      className={cn(
        panelClass,
        embedded ? "px-6 py-10 sm:px-10 sm:py-12" : "px-0 py-2 sm:py-4",
      )}
      aria-labelledby="public-reservation-form-title"
    >
      <header className="text-center">
        <LuxurySectionEyebrow centered className="text-[0.62rem]">
          Reservierung
        </LuxurySectionEyebrow>
        <h2
          id="public-reservation-form-title"
          className="mt-5 font-luxury-serif text-[clamp(1.75rem,3vw,2.25rem)] font-normal tracking-tight text-luxury-cream"
        >
          Tisch{" "}
          <span className="font-luxury-display text-luxury-gold italic">reservieren</span>
        </h2>
        <div className="mx-auto mt-4 h-px w-14 bg-luxury-gold/90" aria-hidden />
      </header>

      <div className="mt-10 space-y-7">
        <div className="grid gap-7 sm:grid-cols-2 sm:gap-x-8">
          <div>
            <FieldLabel htmlFor="reservation-customer-name">Vollständiger Name *</FieldLabel>
            <input
              id="reservation-customer-name"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className={UNDERLINE_CONTROL}
              autoComplete="name"
              aria-invalid={fieldErrors.name ? true : undefined}
            />
            <FieldError message={fieldErrors.name} />
          </div>
          <div>
            <FieldLabel htmlFor="reservation-customer-phone">Telefon *</FieldLabel>
            <input
              id="reservation-customer-phone"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              className={UNDERLINE_CONTROL}
              autoComplete="tel"
              inputMode="tel"
              aria-invalid={fieldErrors.phone ? true : undefined}
            />
            <FieldError message={fieldErrors.phone} />
          </div>
        </div>

        <div className="grid gap-7 sm:grid-cols-2 sm:gap-x-8">
          <div>
            <FieldLabel htmlFor="reservation-party-size">Personen</FieldLabel>
            <select
              id="reservation-party-size"
              value={partySize}
              onChange={(e) => setPartySize(Number(e.target.value))}
              className={cn(UNDERLINE_CONTROL, SELECT_CHEVRON, "cursor-pointer")}
              aria-invalid={fieldErrors.partySize ? true : undefined}
            >
              {Array.from({ length: 20 }, (_, index) => index + 1).map((n) => (
                <option key={n} value={n} className="bg-stone-900 text-stone-100">
                  {n === 1 ? "1 Person" : `${n} Personen`}
                </option>
              ))}
            </select>
            <FieldError message={fieldErrors.partySize} />
          </div>
          <div>
            <FieldLabel htmlFor="reservation-date">Datum *</FieldLabel>
            <select
              id="reservation-date"
              value={reservationDate}
              onChange={(e) => {
                setReservationDate(e.target.value);
                setReservationTime("");
              }}
              className={cn(UNDERLINE_CONTROL, SELECT_CHEVRON, "cursor-pointer")}
              aria-invalid={fieldErrors.date ? true : undefined}
            >
              <option value="" className="bg-stone-900 text-stone-100">
                Datum *
              </option>
              {reservationDateOptions.map((d) => (
                <option key={d.value} value={d.value} className="bg-stone-900 text-stone-100">
                  {d.label}
                </option>
              ))}
            </select>
            <FieldError message={fieldErrors.date} />
          </div>
        </div>

        <div>
          <FieldLabel htmlFor="reservation-time">Uhrzeit *</FieldLabel>
          <select
            id="reservation-time"
            value={reservationTime}
            onChange={(e) => setReservationTime(e.target.value)}
            disabled={!reservationDate}
            className={cn(
              UNDERLINE_CONTROL,
              SELECT_CHEVRON,
              "cursor-pointer disabled:cursor-not-allowed disabled:opacity-50",
            )}
            aria-invalid={fieldErrors.time ? true : undefined}
          >
            <option value="" className="bg-stone-900 text-stone-100">
              {reservationDate ? "Uhrzeit wählen" : "Zuerst Datum wählen"}
            </option>
            {reservationTimeOptions.map((t) => (
              <option key={t.value} value={t.value} className="bg-stone-900 text-stone-100">
                {t.label}
              </option>
            ))}
          </select>
          <FieldError message={fieldErrors.time} />
        </div>

        <div>
          <FieldLabel htmlFor="reservation-email">E-Mail (optional)</FieldLabel>
          <input
            id="reservation-email"
            type="email"
            value={customerEmail}
            onChange={(e) => setCustomerEmail(e.target.value)}
            className={UNDERLINE_CONTROL}
            autoComplete="email"
            aria-invalid={fieldErrors.email ? true : undefined}
          />
          <FieldError message={fieldErrors.email} />
        </div>

        <div>
          <FieldLabel htmlFor="reservation-notes">Hinweis zur Reservierung (optional)</FieldLabel>
          <textarea
            id="reservation-notes"
            value={reservationNotes}
            onChange={(e) => setReservationNotes(e.target.value)}
            rows={4}
            className={cn(
              "w-full resize-y rounded-xl border border-luxury-gold/45 bg-black/20 px-3 py-3",
              "font-serif text-base text-luxury-cream placeholder:text-stone-400/85 sm:text-sm",
              "outline-none transition-colors focus:border-luxury-gold",
            )}
          />
        </div>

        <div className="space-y-4">
          <LegalConsentCheckbox
            checked={legalAccepted}
            onChange={(accepted) => setLegalAccepted(accepted)}
            tone="dark"
            onRememberScroll={embedded ? rememberScrollAnchor : undefined}
            linkClassName="text-luxury-gold underline underline-offset-2"
          />
          <FieldError message={fieldErrors.legal} />
          {reservationError ? <FieldError message={reservationError} /> : null}
          <button
            type="submit"
            disabled={reservationSubmitting}
            className={cn(
              ORDERING_TOUCH,
              "w-full min-h-12 rounded-full border border-luxury-gold/40 bg-luxury-gold-fill px-8 py-3.5",
              "font-serif text-sm font-semibold tracking-[0.14em] text-stone-950 uppercase",
              "transition hover:brightness-105 active:brightness-95 disabled:opacity-55",
            )}
          >
            {reservationSubmitting ? "Wird gesendet…" : "Tisch reservieren"}
          </button>
        </div>
      </div>
    </form>
  );
}