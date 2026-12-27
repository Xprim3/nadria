"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react";
import type { OrderingStorefrontPayload } from "@/lib/data/ordering-storefront";
import type { HoursRow } from "@/lib/ordering/hours";
import {
  generateReservationTimeSlots,
  listReservationDateOptions,
} from "@/lib/reservations/reservation-slots";
import type { InlineReservationScrollAnchor } from "@/lib/public/inline-reservation-scroll";
import { restoreInlineReservationScrollAnchor } from "@/lib/public/inline-reservation-scroll";
import type { PublicReservationSummary } from "@/lib/reservations/types";

export const RESERVATION_STEP_TITLES = [
  "Datum, Uhrzeit & Personen",
  "Deine Daten & Absenden",
  "Bestätigung",
] as const;

export type UseReservationCheckoutParams = {
  hours: HoursRow[];
  slotIntervalMinutes: number;
  restaurant: OrderingStorefrontPayload["restaurant"];
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  /** When true, reset wizard when `active` flips to true (slide sheet). */
  active?: boolean;
  /** When true, reset once on mount (inline homepage form). */
  initializeOnMount?: boolean;
  /** Scroll position to restore when inline confirmation is shown (set in form onSubmit). */
  inlineScrollAnchorRef?: RefObject<InlineReservationScrollAnchor | null>;
};

export function useReservationCheckout(params: UseReservationCheckoutParams) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const sheetWasActiveRef = useRef(false);
  const mountedInitRef = useRef(false);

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

  const resetForm = useCallback(() => {
    setStep(1);
    setSlideDir(1);
    setFieldErrors({});
    setLegalAccepted(false);
    setReservationError(null);
    setReservationResult(null);
    setReservationNotes("");
    setReservationTime("");
    setPartySize(2);
    const firstDate = listReservationDateOptions(params.hours, new Date())[0];
    setReservationDate(firstDate?.value ?? "");
  }, [params.hours]);

  useEffect(() => {
    if (params.initializeOnMount) {
      if (mountedInitRef.current) return;
      mountedInitRef.current = true;
      queueMicrotask(() => resetForm());
      return;
    }

    if (!params.active) {
      sheetWasActiveRef.current = false;
      return;
    }
    if (sheetWasActiveRef.current) return;
    sheetWasActiveRef.current = true;
    queueMicrotask(() => resetForm());
  }, [params.active, params.initializeOnMount, resetForm]);

  useLayoutEffect(() => {
    if (!params.initializeOnMount || reservationResult === null) return;
    const anchor = params.inlineScrollAnchorRef?.current;
    if (!anchor) return;

    const timers: number[] = [];
    const restore = () => restoreInlineReservationScrollAnchor(anchor);

    restore();
    timers.push(window.setTimeout(restore, 0));
    timers.push(window.setTimeout(restore, 50));
    timers.push(window.setTimeout(restore, 120));

    return () => {
      for (const id of timers) window.clearTimeout(id);
    };
  }, [params.initializeOnMount, params.inlineScrollAnchorRef, reservationResult]);

  const reservationDateOptions = useMemo(
    () => listReservationDateOptions(params.hours, new Date()),
    [params.hours],
  );

  const reservationTimeOptions = useMemo(() => {
    if (!reservationDate) return [];
    return generateReservationTimeSlots({
      dateYmd: reservationDate,
      now: new Date(),
      hours: params.hours,
      intervalMinutes: params.slotIntervalMinutes,
    });
  }, [reservationDate, params.hours, params.slotIntervalMinutes]);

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
    const name = params.customerName.trim();
    const phone = params.customerPhone.replace(/[\s()-]/g, "").trim();
    if (name.length < 2) {
      errors.name = "Bitte gib deinen Namen an (mindestens 2 Zeichen).";
    }
    if (phone.length < 6) {
      errors.phone = "Bitte gib eine gültige Telefonnummer an.";
    }
    const email = params.customerEmail.trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = "Bitte gib eine gültige E-Mail-Adresse an.";
    }
    if (!legalAccepted) {
      errors.legal = "Bitte bestätige die AGB und Datenschutzerklärung.";
    }
    return errors;
  }, [params.customerName, params.customerPhone, params.customerEmail, legalAccepted]);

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
          customerName: params.customerName.trim(),
          customerPhone: params.customerPhone.trim(),
          customerEmail: params.customerEmail.trim() || undefined,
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
        if (params.inlineScrollAnchorRef) params.inlineScrollAnchorRef.current = null;
        return;
      }
      if (!body || !("reservationNumber" in body)) {
        setReservationError("Unerwartete Antwort vom Server.");
        if (params.inlineScrollAnchorRef) params.inlineScrollAnchorRef.current = null;
        return;
      }
      if (params.initializeOnMount) {
        setReservationResult(body);
      } else {
        setReservationResult(body);
        goToStep(3, 1);
      }
    } catch {
      setReservationError("Netzwerkfehler. Bitte versuche es erneut.");
      if (params.inlineScrollAnchorRef) params.inlineScrollAnchorRef.current = null;
    } finally {
      setReservationSubmitting(false);
    }
  }, [
    reservationDate,
    reservationTime,
    partySize,
    params.customerName,
    params.customerPhone,
    params.customerEmail,
    reservationNotes,
    goToStep,
    params.initializeOnMount,
  ]);

  const handleBack = useCallback(() => {
    if (step > 1) goToStep(step - 1, -1);
  }, [step, goToStep]);

  const handlePrimaryAction = useCallback(() => {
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
  }, [
    step,
    validateReservationStep1,
    validateReservationStep2,
    goToStep,
    submitReservation,
  ]);

  const validateReservationAll = useCallback((): Record<string, string> => {
    return { ...validateReservationStep1(), ...validateReservationStep2() };
  }, [validateReservationStep1, validateReservationStep2]);

  const handleCombinedSubmit = useCallback(() => {
    const errors = validateReservationAll();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    void submitReservation();
  }, [validateReservationAll, submitReservation]);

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
  const showFooter = step < RESERVATION_STEP_TITLES.length;

  const restaurantAddressLine = useMemo(() => {
    const parts = [
      params.restaurant.address_line,
      [params.restaurant.postal_code, params.restaurant.city].filter(Boolean).join(" "),
    ].filter((p) => p && p.trim().length > 0);
    return parts.join(", ");
  }, [params.restaurant]);

  return {
    scrollRef,
    step,
    slideDir,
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
    handleBack,
    handlePrimaryAction,
    handleCombinedSubmit,
    resetForm,
    totalSteps,
    stepTitle,
    primaryDisabled,
    primaryLabel,
    progressPct,
    showFooter,
    restaurantAddressLine,
  };
}