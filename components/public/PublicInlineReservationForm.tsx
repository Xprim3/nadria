"use client";

import Link from "next/link";
import { useReservationCheckout } from "@/components/ordering/use-reservation-checkout";
import { ReservationStepConfirm } from "@/components/ordering/reservation-flow-sections";
import type { OrderingReservationRestaurant } from "@/lib/data/ordering-storefront";
import type { HoursRow } from "@/lib/ordering/hours";
import {
  captureInlineReservationScrollAnchor,
  restoreInlineReservationScrollAnchor,
  scheduleInlineReservationScrollRestore,
} from "@/lib/public/inline-reservation-scroll";
import { RESERVATION_FORM_ID } from "@/lib/public/reservation-request";
import { useEffect, useRef } from "react";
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
    inlineScrollAnchorRef,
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

  const confirmPanelMinHeightRef = useRef<number | null>(null);

  const rememberScrollAnchor = () => {
    if (reservationSubmitting || reservationResult) return;
    inlineScrollAnchorRef.current = captureInlineReservationScrollAnchor();
  };

  useEffect(() => {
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
  }, [reservationSubmitting, reservationResult]);

  useEffect(() => {
    if (!reservationResult) return;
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
  }, [reservationResult]);

  const panelClass = cn(
    "scroll-mt-header [overflow-anchor:none] outline-none",
    "rounded-sm border border-luxury-gold/35 text-luxury-cream",
    "bg-[rgba(28,18,12,0.78)] shadow-[0_28px_64px_rgba(0,0,0,0.38)] backdrop-blur-[6px]",
    "ring-1 ring-luxury-gold/15 focus-visible:ring-2 focus-visible:ring-luxury-gold/50",
    className,
  );

  if (reservationResult) {
    return (
      <div
        id={RESERVATION_FORM_ID}
        tabIndex={-1}
        className={cn(panelClass, "px-6 py-10 sm:px-10 sm:py-12")}
        style={
          confirmPanelMinHeightRef.current
            ? { minHeight: confirmPanelMinHeightRef.current }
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
            confirmPanelMinHeightRef.current = null;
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
        const panel = event.currentTarget;
        confirmPanelMinHeightRef.current = panel.offsetHeight;
        if (!inlineScrollAnchorRef.current) rememberScrollAnchor();
        const anchor = inlineScrollAnchorRef.current;
        if (anchor) scheduleInlineReservationScrollRestore(anchor);
        handleCombinedSubmit();
      }}
      className={cn(panelClass, "px-6 py-10 sm:px-10 sm:py-12")}
      aria-labelledby="public-reservation-form-title"
    >
      <header className="text-center">
        <h2
          id="public-reservation-form-title"
          className="font-serif text-2xl font-medium tracking-[0.18em] text-luxury-gold uppercase sm:text-[1.75rem]"
        >
          Tisch reservieren
        </h2>
        <div className="mx-auto mt-4 h-px w-14 bg-luxury-gold/90" aria-hidden />
      </header>

      <div className="mt-10 space-y-8">
        <div className="grid gap-8 sm:grid-cols-2 sm:gap-x-10">
          <div>
            <input
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className={UNDERLINE_CONTROL}
              placeholder="Vollständiger Name *"
              autoComplete="name"
              aria-invalid={fieldErrors.name ? true : undefined}
            />
            <FieldError message={fieldErrors.name} />
          </div>
          <div>
            <input
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              className={UNDERLINE_CONTROL}
              placeholder="Telefon *"
              autoComplete="tel"
              inputMode="tel"
              aria-invalid={fieldErrors.phone ? true : undefined}
            />
            <FieldError message={fieldErrors.phone} />
          </div>
        </div>

        <div className="grid gap-8 sm:grid-cols-3 sm:gap-x-8">
          <div>
            <label className="sr-only" htmlFor="reservation-party-size">
              Personen
            </label>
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
            <label className="sr-only" htmlFor="reservation-date">
              Datum
            </label>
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
          <div>
            <label className="sr-only" htmlFor="reservation-time">
              Uhrzeit
            </label>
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
                {reservationDate ? "Uhrzeit *" : "Zuerst Datum"}
              </option>
              {reservationTimeOptions.map((t) => (
                <option key={t.value} value={t.value} className="bg-stone-900 text-stone-100">
                  {t.label}
                </option>
              ))}
            </select>
            <FieldError message={fieldErrors.time} />
          </div>
        </div>

        <div>
          <input
            type="email"
            value={customerEmail}
            onChange={(e) => setCustomerEmail(e.target.value)}
            className={UNDERLINE_CONTROL}
            placeholder="E-Mail (optional)"
            autoComplete="email"
            aria-invalid={fieldErrors.email ? true : undefined}
          />
          <FieldError message={fieldErrors.email} />
        </div>

        <div className="grid gap-8 lg:grid-cols-2 lg:gap-10 lg:items-stretch">
          <div>
            <textarea
              value={reservationNotes}
              onChange={(e) => setReservationNotes(e.target.value)}
              rows={5}
              className={cn(
                "w-full resize-y rounded-sm border border-luxury-gold/45 bg-black/25 px-3 py-3",
                "font-serif text-base text-luxury-cream placeholder:text-stone-400/85 sm:text-sm",
                "outline-none transition-colors focus:border-luxury-gold",
              )}
              placeholder="Hinweis zur Reservierung (optional)"
            />
          </div>

          <div className="flex min-h-full flex-col justify-between gap-6">
            <label className="flex items-start gap-2.5 text-xs leading-relaxed text-stone-300">
              <input
                type="checkbox"
                checked={legalAccepted}
                onChange={(e) => {
                  setLegalAccepted(e.target.checked);
                  rememberScrollAnchor();
                }}
                className="mt-0.5 size-4 shrink-0 rounded border border-luxury-gold/60 bg-transparent accent-luxury-gold"
              />
              <span>
                Ich akzeptiere die{" "}
                <Link
                  href="/agb"
                  className="text-luxury-gold underline underline-offset-2"
                >
                  AGB
                </Link>{" "}
                und die{" "}
                <Link
                  href="/privacy"
                  className="text-luxury-gold underline underline-offset-2"
                >
                  Datenschutzerklärung
                </Link>
                .
              </span>
            </label>
            <FieldError message={fieldErrors.legal} />
            {reservationError ? <FieldError message={reservationError} /> : null}
            <button
              type="submit"
              disabled={reservationSubmitting}
              className={cn(
                ORDERING_TOUCH,
                "mt-auto w-full min-h-12 border border-luxury-gold/40 bg-luxury-gold-fill px-6 py-3.5",
                "font-serif text-base font-semibold tracking-wide text-stone-950 uppercase sm:text-sm",
                "transition hover:brightness-105 active:brightness-95 disabled:opacity-55",
              )}
            >
              {reservationSubmitting ? "Wird gesendet…" : "Tisch reservieren"}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}