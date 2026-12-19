"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { OrderingSlideSheet } from "@/components/ordering/OrderingSlideSheet";
import {
  ReservationStepConfirm,
  ReservationStepContact,
  ReservationStepDateTime,
} from "@/components/ordering/reservation-flow-sections";
import { IconBack, IconClose } from "@/components/ordering/ordering-icons";
import {
  ORDERING_TOUCH,
  StepPanel,
} from "@/components/ordering/ordering-checkout-shared";
import type { OrderingStorefrontPayload } from "@/lib/data/ordering-storefront";
import type { HoursRow } from "@/lib/ordering/hours";
import {
  generateReservationTimeSlots,
  listReservationDateOptions,
} from "@/lib/reservations/reservation-slots";
import type { PublicReservationSummary } from "@/lib/reservations/types";

const RESERVATION_STEP_TITLES = [
  "Datum, Uhrzeit & Personen",
  "Deine Daten & Absenden",
  "Bestätigung",
] as const;

export type CheckoutSheetEntry = "order" | "reservation";

export type OrderingReservationCheckoutProps = {
  open: boolean;
  onRequestClose: () => void;
  hours: HoursRow[];
  slotIntervalMinutes: number;
  restaurant: OrderingStorefrontPayload["restaurant"];
  telHref: string | null;
  customerName: string;
  setCustomerName: (v: string) => void;
  customerPhone: string;
  setCustomerPhone: (v: string) => void;
  customerEmail: string;
  setCustomerEmail: (v: string) => void;
};

export function OrderingReservationCheckout(
  props: OrderingReservationCheckoutProps,
) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const sheetWasOpenRef = useRef(false);
  const [step, setStep] = useState(1);
  const [slideDir, setSlideDir] = useState<1 | -1>(1);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [legalAccepted, setLegalAccepted] = useState(false);
  const [partySize, setPartySize] = useState(2);
  const [reservationDate, setReservationDate] = useState("");
  const [reservationTime, setReservationTime] = useState("");
  const [reservationNotes, setReservationNotes] = useState("");
  const [reservationSubmitting, setReservationSubmitting] = useState(false);
  const [reservationError, setReservationError] = useState<string | null>(null);
  const [reservationResult, setReservationResult] =
    useState<PublicReservationSummary | null>(null);

  const reservationDateOptions = useMemo(
    () => listReservationDateOptions(props.hours, new Date()),
    [props.hours],
  );

  const reservationTimeOptions = useMemo(() => {
    if (!reservationDate) return [];
    return generateReservationTimeSlots({
      dateYmd: reservationDate,
      now: new Date(),
      hours: props.hours,
      intervalMinutes: props.slotIntervalMinutes,
    });
  }, [reservationDate, props.hours, props.slotIntervalMinutes]);

  useEffect(() => {
    if (!props.open) {
      sheetWasOpenRef.current = false;
      return;
    }
    if (sheetWasOpenRef.current) return;
    sheetWasOpenRef.current = true;
    queueMicrotask(() => {
      setStep(1);
      setFieldErrors({});
      setLegalAccepted(false);
      setReservationError(null);
      setReservationResult(null);
      setReservationNotes("");
      setReservationTime("");
      setPartySize(2);
      const firstDate = listReservationDateOptions(props.hours, new Date())[0];
      setReservationDate(firstDate?.value ?? "");
    });
  }, [props.open, props.hours]);

  const goToStep = useCallback((next: number, dir: 1 | -1) => {
    setSlideDir(dir);
    setStep(next);
    setFieldErrors({});
    scrollRef.current?.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  const validateReservationStep1 = useCallback((): Record<string, string> => {
    const errors: Record<string, string> = {};
    if (partySize < 1 || partySize > 20) {
      errors.partySize = "Bitte wähle zwischen 1 und 20 Personen.";
    }
    if (!reservationDate) {
      errors.date = "Bitte wähle ein Datum.";
    }
    if (!reservationTime) {
      errors.time = "Bitte wähle eine Uhrzeit.";
    }
    return errors;
  }, [partySize, reservationDate, reservationTime]);

  const validateReservationStep2 = useCallback((): Record<string, string> => {
    const errors: Record<string, string> = {};
    const name = props.customerName.trim();
    const phone = props.customerPhone.replace(/[\s()-]/g, "").trim();
    if (name.length < 2) {
      errors.name = "Bitte gib deinen Namen an (mindestens 2 Zeichen).";
    }
    if (phone.length < 6) {
      errors.phone = "Bitte gib eine gültige Telefonnummer an.";
    }
    const email = props.customerEmail.trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = "Bitte gib eine gültige E-Mail-Adresse an.";
    }
    if (!legalAccepted) {
      errors.legal = "Bitte bestätige die AGB und Datenschutzerklärung.";
    }
    return errors;
  }, [
    props.customerName,
    props.customerPhone,
    props.customerEmail,
    legalAccepted,
  ]);

  const submitReservation = useCallback(async () => {
    setReservationSubmitting(true);
    setReservationError(null);
    try {
      const res = await fetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reservationDate,
          reservationTime,
          partySize,
          customerName: props.customerName.trim(),
          customerPhone: props.customerPhone.trim(),
          customerEmail: props.customerEmail.trim() || undefined,
          notes: reservationNotes.trim() || undefined,
        }),
      });
      const body = (await res.json().catch(() => null)) as
        | (PublicReservationSummary & { error?: string })
        | { error?: string; message?: string }
        | null;
      if (!res.ok) {
        const errMsg =
          body && "error" in body && typeof body.error === "string"
            ? body.error
            : body && "message" in body && typeof body.message === "string"
              ? body.message
              : "Reservierung konnte nicht gesendet werden.";
        setReservationError(errMsg);
        return;
      }
      if (!body || !("reservationNumber" in body)) {
        setReservationError("Unerwartete Antwort vom Server.");
        return;
      }
      setReservationResult(body);
      goToStep(3, 1);
    } catch {
      setReservationError("Netzwerkfehler. Bitte versuche es erneut.");
    } finally {
      setReservationSubmitting(false);
    }
  }, [
    reservationDate,
    reservationTime,
    partySize,
    props.customerName,
    props.customerPhone,
    props.customerEmail,
    reservationNotes,
    goToStep,
  ]);

  const handleBack = () => {
    if (step > 1) goToStep(step - 1, -1);
  };

  const handlePrimaryAction = () => {
    if (step === 1) {
      const errors = validateReservationStep1();
      if (Object.keys(errors).length > 0) {
        setFieldErrors(errors);
        return;
      }
      goToStep(2, 1);
      return;
    }
    if (step === 2) {
      const errors = validateReservationStep2();
      if (Object.keys(errors).length > 0) {
        setFieldErrors(errors);
        return;
      }
      void submitReservation();
    }
  };

  const totalSteps = RESERVATION_STEP_TITLES.length;
  const stepTitle = RESERVATION_STEP_TITLES[step - 1];

  const primaryDisabled = step === 2 && reservationSubmitting;

  const primaryLabel =
    step === 1
      ? "Weiter"
      : step === 2
        ? reservationSubmitting
          ? "Wird gesendet…"
          : "Tisch reservieren"
        : "Weiter";

  const progressPct = (step / totalSteps) * 100;

  const restaurantAddressLine = useMemo(() => {
    const parts = [
      props.restaurant.address_line,
      [props.restaurant.postal_code, props.restaurant.city].filter(Boolean).join(" "),
    ].filter((p) => p && p.trim().length > 0);
    return parts.join(", ");
  }, [props.restaurant]);

  const showFooter = step < RESERVATION_STEP_TITLES.length;

  const header = (
    <div className="relative z-10 shrink-0 touch-none overscroll-none border-b border-stone-200/70 bg-[#faf7f2] px-3 pb-3 pt-[max(0.5rem,env(safe-area-inset-top,0px))] lg:px-4 lg:pt-4">
      <div
        className="pointer-events-none absolute inset-x-0 top-2 flex justify-center lg:hidden"
        aria-hidden
      >
        <div className="h-1 w-10 rounded-full bg-stone-300" />
      </div>
      <div className="flex items-start gap-3 pt-4 lg:pt-0">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-stone-500">
            Schritt {step} von {totalSteps}
          </p>
          <h2
            id="ordering-reservation-checkout-title"
            className="truncate font-serif text-lg font-medium text-stone-950"
          >
            {stepTitle}
          </h2>
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-stone-200">
            <div
              className="h-full rounded-full bg-red-900 transition-[width] duration-200 ease-out motion-reduce:transition-none"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
        <button
          type="button"
          onClick={props.onRequestClose}
          aria-label="Schließen"
          className={`${ORDERING_TOUCH} inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-800 shadow-sm`}
        >
          <IconClose className="h-5 w-5" />
        </button>
      </div>
    </div>
  );

  const primaryButtonClass = `min-h-12 flex-1 rounded-full bg-red-900 px-3 py-3 text-sm font-semibold leading-tight text-amber-50 disabled:opacity-50 ${ORDERING_TOUCH}`;

  const footer = showFooter ? (
    step > 1 ? (
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={handleBack}
          className={`${ORDERING_TOUCH} inline-flex min-h-12 shrink-0 items-center gap-1.5 rounded-full border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-800`}
        >
          <IconBack className="h-4 w-4" />
          Zurück
        </button>
        <button
          type="button"
          disabled={primaryDisabled}
          onClick={handlePrimaryAction}
          className={primaryButtonClass}
        >
          {primaryLabel}
        </button>
      </div>
    ) : (
      <button
        type="button"
        disabled={primaryDisabled}
        onClick={handlePrimaryAction}
        className={`${ORDERING_TOUCH} min-h-12 w-full rounded-full bg-red-900 px-4 py-3 text-sm font-semibold text-amber-50 disabled:opacity-50`}
      >
        {primaryLabel}
      </button>
    )
  ) : null;

  return (
    <OrderingSlideSheet
      open={props.open}
      onRequestClose={props.onRequestClose}
      labelledBy="ordering-reservation-checkout-title"
      header={header}
      footer={footer}
      bodyRef={scrollRef}
      desktopVariant="modal"
    >
      <StepPanel step={step} direction={slideDir}>
        {step === 1 ? (
          <ReservationStepDateTime
            partySize={partySize}
            setPartySize={setPartySize}
            reservationDate={reservationDate}
            setReservationDate={setReservationDate}
            reservationTime={reservationTime}
            setReservationTime={setReservationTime}
            dateOptions={reservationDateOptions}
            timeOptions={reservationTimeOptions}
            fieldErrors={fieldErrors}
          />
        ) : null}

        {step === 2 ? (
          <ReservationStepContact
            customerName={props.customerName}
            setCustomerName={props.setCustomerName}
            customerPhone={props.customerPhone}
            setCustomerPhone={props.setCustomerPhone}
            customerEmail={props.customerEmail}
            setCustomerEmail={props.setCustomerEmail}
            notes={reservationNotes}
            setNotes={setReservationNotes}
            legalAccepted={legalAccepted}
            setLegalAccepted={setLegalAccepted}
            fieldErrors={fieldErrors}
            submitError={reservationError}
          />
        ) : null}

        {step === 3 && reservationResult ? (
          <ReservationStepConfirm
            reservation={reservationResult}
            restaurantName={props.restaurant.name}
            addressLine={restaurantAddressLine}
            telHref={props.telHref}
            phone={props.restaurant.phone}
            onDone={props.onRequestClose}
          />
        ) : null}
      </StepPanel>
    </OrderingSlideSheet>
  );
}