"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { StoredCart } from "@/components/ordering/cart-types";
import { OrderingSlideSheet } from "@/components/ordering/OrderingSlideSheet";
import {
  ReservationStepConfirm,
  ReservationStepContact,
  ReservationStepDateTime,
} from "@/components/ordering/reservation-flow-sections";
import {
  IconBack,
  IconCardTerminal,
  IconCash,
  IconClock,
  IconClose,
  IconDelivery,
  IconPickup,
  IconTable,
} from "@/components/ordering/ordering-icons";
import type { OrderingStorefrontPayload } from "@/lib/data/ordering-storefront";
import { formatPriceCentsDe } from "@/lib/format";
import type { OpenStatusResult } from "@/lib/open-status";
import type { CatalogMenuItem } from "@/lib/ordering/catalog";
import { findActiveDeliveryZoneForPostal } from "@/lib/ordering/delivery-zone-postal";
import type { HoursRow } from "@/lib/ordering/hours";
import type { CheckoutBreakdown } from "@/lib/ordering/pricing";
import type { FulfillmentType, PaymentMethod } from "@/lib/ordering/types";
import {
  generateReservationTimeSlots,
  listReservationDateOptions,
} from "@/lib/reservations/reservation-slots";
import type { PublicReservationSummary } from "@/lib/reservations/types";

const ORDERING_TOUCH = "touch-manipulation";
const ORDER_TOTAL_STEPS = 5;

const ORDER_STEP_TITLES = [
  "Warenkorb",
  "Bestellart",
  "Deine Daten",
  "Termin",
  "Zahlungsart",
] as const;

const RESERVATION_STEP_TITLES = [
  "Datum, Uhrzeit & Personen",
  "Deine Daten & Absenden",
  "Bestätigung",
] as const;

export type CheckoutSheetEntry = "order" | "reservation";
export type BestellartChoice = "reservation" | FulfillmentType;

const ORDERING_FIELD_CLASS =
  "mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-base text-stone-900 shadow-sm outline-none transition-[border-color,box-shadow] focus:border-red-900 focus:ring-2 focus:ring-red-900/20 sm:text-sm";

function formatFeeLabel(cents: number): string {
  return cents === 0 ? "Kostenlos" : formatPriceCentsDe(cents);
}

function orderingAllowedNow(
  openStatus: OpenStatusResult,
  allowPreorders: boolean,
): boolean {
  return openStatus.state === "open" || allowPreorders;
}

function CustomRadio({ selected }: { selected: boolean }) {
  return (
    <span
      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
        selected ? "border-red-900" : "border-stone-300"
      }`}
      aria-hidden
    >
      {selected ? <span className="h-2.5 w-2.5 rounded-full bg-red-900" /> : null}
    </span>
  );
}

function SelectableRow({
  selected,
  onSelect,
  icon,
  title,
  subtitle,
}: {
  selected: boolean;
  onSelect: () => void;
  icon: ReactNode;
  title: string;
  subtitle: string;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`${ORDERING_TOUCH} flex w-full items-center gap-3.5 rounded-xl border bg-white px-4 py-3.5 text-left transition-colors ${
        selected
          ? "border-red-900 ring-1 ring-red-900/20"
          : "border-stone-200 hover:border-stone-300"
      }`}
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-stone-100 text-red-900">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-stone-950">{title}</span>
        <span className="mt-0.5 block text-sm text-stone-600">{subtitle}</span>
      </span>
      <CustomRadio selected={selected} />
    </button>
  );
}

function CheckoutPriceSummary({
  breakdown,
  deliveryZone,
  compact = false,
}: {
  breakdown: CheckoutBreakdown;
  deliveryZone: OrderingStorefrontPayload["deliveryZones"][0] | null;
  compact?: boolean;
}) {
  return (
    <dl className={`space-y-1 text-sm ${compact ? "" : "border-t border-stone-200 pt-3"}`}>
      <div className="flex justify-between gap-3">
        <dt>Zwischensumme</dt>
        <dd>{formatPriceCentsDe(breakdown.subtotalCents)}</dd>
      </div>
      {breakdown.deliveryFeeState.kind === "pickup" ? (
        <div className="flex justify-between gap-3">
          <dt>Abholung</dt>
          <dd>{formatFeeLabel(0)}</dd>
        </div>
      ) : null}
      {breakdown.deliveryFeeState.kind === "pending" ? (
        <div className="flex justify-between gap-3">
          <dt>Liefergebühr</dt>
          <dd className="text-right text-stone-600">
            {deliveryZone
              ? `ca. ${formatFeeLabel(deliveryZone.fee_cents)} (nach PLZ)`
              : "wird nach PLZ berechnet"}
          </dd>
        </div>
      ) : null}
      {breakdown.deliveryFeeState.kind === "unavailable" ? (
        <div className="flex justify-between gap-3">
          <dt>Liefergebühr</dt>
          <dd className="text-right font-medium text-red-800">PLZ nicht im Liefergebiet</dd>
        </div>
      ) : null}
      {breakdown.deliveryFeeState.kind === "fee" ? (
        <div className="flex justify-between gap-3">
          <dt>Liefergebühr</dt>
          <dd>{formatFeeLabel(breakdown.deliveryFeeState.cents)}</dd>
        </div>
      ) : null}
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-t border-stone-200/80 pt-2 font-semibold text-stone-950">
        <dt>Gesamt</dt>
        <dd className="text-right">
          {formatPriceCentsDe(breakdown.displayTotalCents)}
          {breakdown.displayTotalHint ? (
            <span className="ml-1 text-xs font-normal text-stone-600">
              {breakdown.displayTotalHint}
            </span>
          ) : null}
        </dd>
      </div>
    </dl>
  );
}

function StepPanel({
  step,
  direction,
  children,
}: {
  step: number;
  direction: 1 | -1;
  children: ReactNode;
}) {
  const enterClass =
    direction > 0
      ? "ordering-checkout-step-enter-right"
      : "ordering-checkout-step-enter-left";

  return (
    <div key={step} className={enterClass}>
      {children}
    </div>
  );
}

export type OrderingCheckoutFlowProps = {
  open: boolean;
  onRequestClose: () => void;
  entryFlow: CheckoutSheetEntry;
  cart: StoredCart;
  hours: HoursRow[];
  slotIntervalMinutes: number;
  restaurant: OrderingStorefrontPayload["restaurant"];
  telHref: string | null;
  itemsById: Map<string, CatalogMenuItem & { categoryName: string }>;
  breakdown: CheckoutBreakdown | null;
  deliveryZone: OrderingStorefrontPayload["deliveryZones"][0] | null;
  deliveryZones: OrderingStorefrontPayload["deliveryZones"];
  pickupEnabled: boolean;
  deliveryEnabled: boolean;
  openStatus: OpenStatusResult;
  allowPreorders: boolean;
  onFulfillment: (mode: FulfillmentType) => void;
  cartHasFulfillmentConflict: boolean;
  onDeliveryZone: (id: string) => void;
  customerName: string;
  setCustomerName: (v: string) => void;
  customerPhone: string;
  setCustomerPhone: (v: string) => void;
  customerEmail: string;
  setCustomerEmail: (v: string) => void;
  customerNotes: string;
  setCustomerNotes: (v: string) => void;
  street: string;
  setStreet: (v: string) => void;
  houseNumber: string;
  setHouseNumber: (v: string) => void;
  postalCode: string;
  setPostalCode: (v: string) => void;
  city: string;
  setCity: (v: string) => void;
  floorNotes: string;
  setFloorNotes: (v: string) => void;
  requestedTimeType: "asap" | "scheduled";
  setRequestedTimeType: (v: "asap" | "scheduled") => void;
  requestedForIso: string;
  setRequestedForIso: (v: string) => void;
  timeSlots: { iso: string; label: string }[];
  paymentMethod: PaymentMethod;
  setPaymentMethod: (v: PaymentMethod) => void;
  pickupEtaMinutes: number;
  deliveryEtaMinutes: number;
  globalMinOrderCents: number;
  honeypot: string;
  setHoneypot: (v: string) => void;
  submitError: string | null;
  submitting: boolean;
  onSubmit: () => void;
  onUpdateLine: (key: string, quantity: number) => void;
};

export function OrderingCheckoutFlow(props: OrderingCheckoutFlowProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [activeFlow, setActiveFlow] = useState<CheckoutSheetEntry>("order");
  const [step, setStep] = useState(1);
  const [slideDir, setSlideDir] = useState<1 | -1>(1);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [legalAccepted, setLegalAccepted] = useState(false);
  const [bestellartChoice, setBestellartChoice] = useState<BestellartChoice>("pickup");
  const [partySize, setPartySize] = useState(2);
  const [reservationDate, setReservationDate] = useState("");
  const [reservationTime, setReservationTime] = useState("");
  const [reservationNotes, setReservationNotes] = useState("");
  const [reservationLegalAccepted, setReservationLegalAccepted] = useState(false);
  const [reservationSubmitting, setReservationSubmitting] = useState(false);
  const [reservationError, setReservationError] = useState<string | null>(null);
  const [reservationResult, setReservationResult] =
    useState<PublicReservationSummary | null>(null);
  const [reservationFromOrderStep2, setReservationFromOrderStep2] = useState(false);

  const canOrder = orderingAllowedNow(props.openStatus, props.allowPreorders);
  const etaMinutes =
    props.cart.fulfillment === "pickup"
      ? props.pickupEtaMinutes
      : props.deliveryEtaMinutes;

  const pricedByItemId = useMemo(() => {
    const map = new Map<string, number>();
    for (const line of props.breakdown?.lines ?? []) {
      map.set(line.menuItemId, line.unitTotalCents);
    }
    return map;
  }, [props.breakdown?.lines]);

  const minActiveDeliveryFee = useMemo(() => {
    const fees = props.deliveryZones
      .filter((z) => z.is_active)
      .map((z) => z.fee_cents);
    if (fees.length === 0) return null;
    return Math.min(...fees);
  }, [props.deliveryZones]);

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
    if (props.open) {
      queueMicrotask(() => {
        setActiveFlow(props.entryFlow);
        setStep(1);
        setFieldErrors({});
        setLegalAccepted(false);
        setReservationLegalAccepted(false);
        setReservationError(null);
        setReservationResult(null);
        setReservationNotes("");
        setReservationTime("");
        setPartySize(2);
        setReservationFromOrderStep2(false);
        setBestellartChoice(props.cart.fulfillment);
        const firstDate = listReservationDateOptions(props.hours, new Date())[0];
        setReservationDate(firstDate?.value ?? "");
      });
    }
  }, [props.open, props.entryFlow, props.cart.fulfillment, props.hours]);

  const cartFulfillment = props.cart.fulfillment;
  const deliveryZones = props.deliveryZones;
  const customerPostalCode = props.postalCode;
  const onDeliveryZone = props.onDeliveryZone;

  useEffect(() => {
    if (cartFulfillment !== "delivery") return;
    const matched = findActiveDeliveryZoneForPostal(
      deliveryZones,
      customerPostalCode,
    );
    if (matched) onDeliveryZone(matched.id);
  }, [customerPostalCode, cartFulfillment, deliveryZones, onDeliveryZone]);

  const goToStep = useCallback((next: number, dir: 1 | -1) => {
    setSlideDir(dir);
    setStep(next);
    setFieldErrors({});
    scrollRef.current?.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  const validateStep3 = useCallback((): Record<string, string> => {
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
    if (props.cart.fulfillment === "delivery") {
      if (!props.street.trim()) errors.street = "Straße ist erforderlich.";
      if (!props.houseNumber.trim()) errors.houseNumber = "Hausnummer ist erforderlich.";
      if (!props.postalCode.trim()) errors.postalCode = "PLZ ist erforderlich.";
      if (!props.city.trim()) errors.city = "Ort ist erforderlich.";
      if (props.breakdown?.deliveryFeeState.kind === "unavailable") {
        errors.postalCode = "Lieferung ist für diese PLZ nicht verfügbar.";
      } else if (!props.deliveryZone || !props.cart.deliveryZoneId) {
        errors.postalCode =
          "Kein Liefergebiet für diese PLZ gefunden. Bitte PLZ prüfen.";
      }
      if (props.breakdown && !props.breakdown.minOrderMet) {
        errors.minOrder = `Mindestbestellwert: ${formatPriceCentsDe(props.breakdown.effectiveMinOrderCents)}`;
      }
    }
    if (props.cartHasFulfillmentConflict) {
      errors.cart = "Einige Gerichte passen nicht zu deiner Bestellart.";
    }
    return errors;
  }, [props]);

  const validateStep4 = useCallback((): Record<string, string> => {
    const errors: Record<string, string> = {};
    if (props.requestedTimeType === "scheduled") {
      if (props.timeSlots.length === 0) {
        errors.time =
          "Für heute sind keine Zeitfenster mehr verfügbar. Bitte wähle „So schnell wie möglich“.";
      } else if (!props.requestedForIso) {
        errors.time = "Bitte wähle eine Wunschuhrzeit für heute.";
      }
    }
    return errors;
  }, [props]);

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
    if (!reservationLegalAccepted) {
      errors.legal = "Bitte bestätige die AGB und Datenschutzerklärung.";
    }
    return errors;
  }, [
    props.customerName,
    props.customerPhone,
    props.customerEmail,
    reservationLegalAccepted,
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
    if (activeFlow === "reservation") {
      if (step === 1 && reservationFromOrderStep2) {
        setActiveFlow("order");
        setReservationFromOrderStep2(false);
        setBestellartChoice("reservation");
        goToStep(2, -1);
        return;
      }
      if (step > 1) {
        goToStep(step - 1, -1);
      }
      return;
    }
    goToStep(step - 1, -1);
  };

  const handlePrimaryAction = () => {
    if (activeFlow === "reservation") {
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
      return;
    }

    if (step === 1) {
      if (props.cart.lines.length === 0 || !canOrder) return;
      goToStep(2, 1);
      return;
    }
    if (step === 2) {
      if (bestellartChoice === "reservation") {
        setActiveFlow("reservation");
        setReservationFromOrderStep2(true);
        goToStep(1, 1);
        return;
      }
      goToStep(3, 1);
      return;
    }
    if (step === 3) {
      const errors = validateStep3();
      if (Object.keys(errors).length > 0) {
        setFieldErrors(errors);
        return;
      }
      goToStep(4, 1);
      return;
    }
    if (step === 4) {
      const errors = validateStep4();
      if (Object.keys(errors).length > 0) {
        setFieldErrors(errors);
        return;
      }
      goToStep(5, 1);
      return;
    }
    if (!legalAccepted) {
      setFieldErrors({ legal: "Bitte bestätige die AGB und Datenschutzerklärung." });
      return;
    }
    props.onSubmit();
  };

  const totalSteps =
    activeFlow === "reservation" ? RESERVATION_STEP_TITLES.length : ORDER_TOTAL_STEPS;
  const stepTitle =
    activeFlow === "reservation"
      ? RESERVATION_STEP_TITLES[step - 1]
      : ORDER_STEP_TITLES[step - 1];

  const primaryDisabled =
    activeFlow === "reservation"
      ? step === 2 && reservationSubmitting
      : (step === 1 &&
          (props.cart.lines.length === 0 || !canOrder || props.cartHasFulfillmentConflict)) ||
        (step === 2 &&
          bestellartChoice === "pickup" &&
          !props.pickupEnabled) ||
        (step === 2 &&
          bestellartChoice === "delivery" &&
          !props.deliveryEnabled) ||
        (step === 5 &&
          (props.submitting ||
            !props.breakdown?.checkoutReady ||
            props.cartHasFulfillmentConflict ||
            !legalAccepted));

  const primaryLabel =
    activeFlow === "reservation"
      ? step === 1
        ? "Weiter"
        : step === 2
          ? reservationSubmitting
            ? "Wird gesendet…"
            : "Tisch reservieren"
          : "Weiter"
      : step < 5
        ? "Weiter"
        : props.submitting
          ? "Wird gesendet…"
          : props.breakdown
            ? `Zahlungspflichtig bestellen · ${formatPriceCentsDe(props.breakdown.displayTotalCents)}`
            : "Zahlungspflichtig bestellen";

  const progressPct = (step / totalSteps) * 100;

  const restaurantAddressLine = useMemo(() => {
    const parts = [
      props.restaurant.address_line,
      [props.restaurant.postal_code, props.restaurant.city].filter(Boolean).join(" "),
    ].filter((p) => p && p.trim().length > 0);
    return parts.join(", ");
  }, [props.restaurant]);

  const showFooter =
    activeFlow !== "reservation" || step < RESERVATION_STEP_TITLES.length;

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
            id="ordering-checkout-title"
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
          className={`${ORDERING_TOUCH} hidden h-11 w-11 shrink-0 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-800 shadow-sm sm:inline-flex`}
        >
          <IconClose className="h-5 w-5" />
        </button>
      </div>
    </div>
  );

  const primaryButtonClass = `min-h-12 flex-1 rounded-full bg-red-900 px-3 py-3 text-sm font-semibold leading-tight text-amber-50 disabled:opacity-50 ${ORDERING_TOUCH}`;

  const reservationShowBackOnStep1 =
    activeFlow === "reservation" && step === 1 && reservationFromOrderStep2;

  const footer = showFooter ? (
    step > 1 || reservationShowBackOnStep1 ? (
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

  const isCashSelected =
    props.paymentMethod === "cash_pickup" ||
    props.paymentMethod === "cash_delivery";

  const setCashPayment = () => {
    props.setPaymentMethod(
      props.cart.fulfillment === "pickup" ? "cash_pickup" : "cash_delivery",
    );
  };
  const setCardPayment = () => {
    props.setPaymentMethod(
      props.cart.fulfillment === "pickup" ? "card_pickup" : "card_delivery",
    );
  };

  const cashSubtitle =
    props.cart.fulfillment === "pickup"
      ? "Bar bezahlen bei Abholung"
      : "Bar bezahlen bei Lieferung";
  const cardSubtitle =
    props.cart.fulfillment === "pickup"
      ? "Mit Karte bezahlen bei Abholung"
      : "Mit Karte am Gerät bei Lieferung";

  return (
    <OrderingSlideSheet
      open={props.open}
      onRequestClose={props.onRequestClose}
      labelledBy="ordering-checkout-title"
      header={header}
      footer={footer}
      bodyRef={scrollRef}
    >
      <StepPanel step={step} direction={slideDir}>
        {activeFlow === "reservation" && step === 1 ? (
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

        {activeFlow === "reservation" && step === 2 ? (
          <ReservationStepContact
            customerName={props.customerName}
            setCustomerName={props.setCustomerName}
            customerPhone={props.customerPhone}
            setCustomerPhone={props.setCustomerPhone}
            customerEmail={props.customerEmail}
            setCustomerEmail={props.setCustomerEmail}
            notes={reservationNotes}
            setNotes={setReservationNotes}
            legalAccepted={reservationLegalAccepted}
            setLegalAccepted={setReservationLegalAccepted}
            fieldErrors={fieldErrors}
            submitError={reservationError}
          />
        ) : null}

        {activeFlow === "reservation" && step === 3 && reservationResult ? (
          <ReservationStepConfirm
            reservation={reservationResult}
            restaurantName={props.restaurant.name}
            addressLine={restaurantAddressLine}
            telHref={props.telHref}
            phone={props.restaurant.phone}
            onDone={props.onRequestClose}
          />
        ) : null}

        {activeFlow === "order" && step === 1 ? (
          <div className="space-y-4 pb-2">
            {props.cart.lines.length === 0 ? (
              <p className="text-sm text-stone-600">Noch keine Gerichte im Warenkorb.</p>
            ) : (
              <ul className="space-y-3 text-sm">
                {props.cart.lines.map((line) => {
                  const item = props.itemsById.get(line.menuItemId);
                  if (!item) return null;
                  const unit = pricedByItemId.get(line.menuItemId);
                  const lineTotal =
                    unit !== undefined ? unit * line.quantity : null;
                  return (
                    <li key={line.key} className="border-b border-stone-100 pb-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-stone-950">{item.name}</p>
                          {lineTotal !== null ? (
                            <p className="mt-0.5 text-stone-600">
                              {formatPriceCentsDe(lineTotal)}
                            </p>
                          ) : null}
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              props.onUpdateLine(line.key, line.quantity - 1)
                            }
                            className={`h-9 w-9 rounded-lg bg-stone-100 text-lg ${ORDERING_TOUCH}`}
                            aria-label="Menge verringern"
                          >
                            −
                          </button>
                          <span className="w-7 text-center font-semibold">
                            {line.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              props.onUpdateLine(line.key, line.quantity + 1)
                            }
                            className={`h-9 w-9 rounded-lg bg-stone-100 text-lg ${ORDERING_TOUCH}`}
                            aria-label="Menge erhöhen"
                          >
                            +
                          </button>
                        </div>
                      </div>
                      {line.note ? (
                        <p className="mt-1 text-xs text-stone-500">Notiz: {line.note}</p>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
            {props.breakdown ? (
              <dl className="space-y-1 border-t border-stone-200 pt-3 text-sm">
                <div className="flex justify-between gap-3">
                  <dt>Zwischensumme</dt>
                  <dd>{formatPriceCentsDe(props.breakdown.subtotalCents)}</dd>
                </div>
                <div className="flex justify-between gap-3 font-semibold text-stone-950">
                  <dt>Gesamt</dt>
                  <dd>{formatPriceCentsDe(props.breakdown.displayTotalCents)}</dd>
                </div>
              </dl>
            ) : null}
            {!canOrder ? (
              <p className="text-sm font-medium text-amber-900">
                Bestellungen sind derzeit nicht möglich. Bitte versuche es später
                erneut oder rufe uns an.
              </p>
            ) : null}
            {props.cartHasFulfillmentConflict ? (
              <p className="text-sm font-medium text-red-800">
                Einige Gerichte passen nicht zu deiner Bestellart. Bitte passe den
                Warenkorb an.
              </p>
            ) : null}
          </div>
        ) : null}

        {activeFlow === "order" && step === 2 ? (
          <div className="space-y-3 pb-2">
            <SelectableRow
              selected={bestellartChoice === "reservation"}
              onSelect={() => setBestellartChoice("reservation")}
              icon={<IconTable className="h-5 w-5" />}
              title="Reservierung"
              subtitle="Tisch im Restaurant reservieren (ohne Essensbestellung)"
            />
            {props.pickupEnabled ? (
              <SelectableRow
                selected={bestellartChoice === "pickup"}
                onSelect={() => {
                  setBestellartChoice("pickup");
                  props.onFulfillment("pickup");
                }}
                icon={<IconPickup className="h-5 w-5" />}
                title="Abholung"
                subtitle={`Kostenlos · ca. ${props.pickupEtaMinutes} Min.`}
              />
            ) : null}
            {props.deliveryEnabled ? (
              <SelectableRow
                selected={bestellartChoice === "delivery"}
                onSelect={() => {
                  setBestellartChoice("delivery");
                  props.onFulfillment("delivery");
                }}
                icon={<IconDelivery className="h-5 w-5" />}
                title="Lieferung"
                subtitle={
                  minActiveDeliveryFee !== null
                    ? `Liefergebühr je nach PLZ · ab ${formatFeeLabel(minActiveDeliveryFee)} · ca. ${props.deliveryEtaMinutes} Min.`
                    : `Liefergebühr je nach PLZ · ca. ${props.deliveryEtaMinutes} Min.`
                }
              />
            ) : null}
            {props.cartHasFulfillmentConflict ? (
              <p className="text-sm font-medium text-red-800">
                Einige Gerichte in deinem Warenkorb sind für diese Bestellart nicht
                verfügbar.
              </p>
            ) : null}
          </div>
        ) : null}

        {activeFlow === "order" && step === 3 ? (
          <div className="space-y-3 pb-2 text-sm">
            {fieldErrors.cart ? (
              <p className="font-medium text-red-800">{fieldErrors.cart}</p>
            ) : null}
            <label className="block">
              Name *
              <input
                value={props.customerName}
                onChange={(e) => props.setCustomerName(e.target.value)}
                className={ORDERING_FIELD_CLASS}
                autoComplete="name"
              />
              {fieldErrors.name ? (
                <p className="mt-1 text-xs font-medium text-red-800">{fieldErrors.name}</p>
              ) : null}
            </label>
            <label className="block">
              Telefon *
              <input
                value={props.customerPhone}
                onChange={(e) => props.setCustomerPhone(e.target.value)}
                className={ORDERING_FIELD_CLASS}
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
                value={props.customerEmail}
                onChange={(e) => props.setCustomerEmail(e.target.value)}
                className={ORDERING_FIELD_CLASS}
                autoComplete="email"
              />
              {fieldErrors.email ? (
                <p className="mt-1 text-xs font-medium text-red-800">{fieldErrors.email}</p>
              ) : null}
            </label>
            <label className="block">
              Hinweis zur Bestellung (optional)
              <textarea
                value={props.customerNotes}
                onChange={(e) => props.setCustomerNotes(e.target.value)}
                rows={2}
                className={ORDERING_FIELD_CLASS}
              />
            </label>

            {props.cart.fulfillment === "delivery" ? (
              <>
                <label className="block">
                  Straße und Hausnummer *
                  <div className="mt-1 grid grid-cols-3 gap-2">
                    <input
                      value={props.street}
                      onChange={(e) => props.setStreet(e.target.value)}
                      className={`${ORDERING_FIELD_CLASS} col-span-2 mt-0`}
                      placeholder="Straße"
                      autoComplete="street-address"
                    />
                    <input
                      value={props.houseNumber}
                      onChange={(e) => props.setHouseNumber(e.target.value)}
                      className={`${ORDERING_FIELD_CLASS} mt-0`}
                      placeholder="Nr."
                    />
                  </div>
                  {fieldErrors.street ? (
                    <p className="mt-1 text-xs font-medium text-red-800">
                      {fieldErrors.street}
                    </p>
                  ) : null}
                  {fieldErrors.houseNumber ? (
                    <p className="mt-1 text-xs font-medium text-red-800">
                      {fieldErrors.houseNumber}
                    </p>
                  ) : null}
                </label>
                <label className="block">
                  PLZ *
                  <input
                    value={props.postalCode}
                    onChange={(e) => props.setPostalCode(e.target.value)}
                    className={ORDERING_FIELD_CLASS}
                    inputMode="numeric"
                    autoComplete="postal-code"
                  />
                  {props.postalCode.trim() && props.deliveryZone ? (
                    <p className="mt-1 text-xs text-stone-600">
                      Liefergebiet: {props.deliveryZone.name}
                      {" · "}
                      Liefergebühr {formatFeeLabel(props.deliveryZone.fee_cents)}
                      {" · "}
                      Mindestbestellwert{" "}
                      {formatPriceCentsDe(
                        Math.max(
                          props.globalMinOrderCents,
                          props.deliveryZone.min_order_cents,
                        ),
                      )}
                    </p>
                  ) : props.postalCode.trim() ? (
                    <p className="mt-1 text-xs font-medium text-red-800">
                      Kein Liefergebiet für diese PLZ.
                    </p>
                  ) : null}
                  {fieldErrors.postalCode ? (
                    <p className="mt-1 text-xs font-medium text-red-800">
                      {fieldErrors.postalCode}
                    </p>
                  ) : null}
                </label>
                <label className="block">
                  Ort *
                  <input
                    value={props.city}
                    onChange={(e) => props.setCity(e.target.value)}
                    className={ORDERING_FIELD_CLASS}
                    autoComplete="address-level2"
                  />
                  {fieldErrors.city ? (
                    <p className="mt-1 text-xs font-medium text-red-800">{fieldErrors.city}</p>
                  ) : null}
                </label>
                <label className="block">
                  Etage / Klingel (optional)
                  <input
                    value={props.floorNotes}
                    onChange={(e) => props.setFloorNotes(e.target.value)}
                    className={ORDERING_FIELD_CLASS}
                  />
                </label>
                {fieldErrors.minOrder ? (
                  <p className="font-medium text-amber-900">{fieldErrors.minOrder}</p>
                ) : null}
              </>
            ) : null}
          </div>
        ) : null}

        {activeFlow === "order" && step === 4 ? (
          <div className="space-y-3 pb-2">
            <SelectableRow
              selected={props.requestedTimeType === "asap"}
              onSelect={() => props.setRequestedTimeType("asap")}
              icon={<IconClock className="h-5 w-5" />}
              title="So schnell wie möglich"
              subtitle={`Vorbereitung ca. ${etaMinutes} Min.`}
            />
            <div className="space-y-2">
              <SelectableRow
                selected={props.requestedTimeType === "scheduled"}
                onSelect={() => props.setRequestedTimeType("scheduled")}
                icon={<IconClock className="h-5 w-5" />}
                title="Wunschuhrzeit (heute)"
                subtitle="Uhrzeit für heute wählen"
              />
              {props.requestedTimeType === "scheduled" ? (
                props.timeSlots.length === 0 ? (
                  <p className="text-sm leading-relaxed text-stone-600">
                    Für heute sind keine weiteren Zeitfenster mehr verfügbar. Bitte
                    wähle „So schnell wie möglich“, falls wir noch geöffnet haben.
                  </p>
                ) : (
                  <select
                    value={props.requestedForIso}
                    onChange={(e) => props.setRequestedForIso(e.target.value)}
                    className={ORDERING_FIELD_CLASS}
                    aria-label="Uhrzeit für heute"
                  >
                    <option value="">Uhrzeit wählen</option>
                    {props.timeSlots.map((s) => (
                      <option key={s.iso} value={s.iso}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                )
              ) : null}
            </div>
            {fieldErrors.time ? (
              <p className="text-sm font-medium text-red-800">{fieldErrors.time}</p>
            ) : null}
          </div>
        ) : null}

        {activeFlow === "order" && step === 5 ? (
          <div className="space-y-4 pb-2">
            <div className="space-y-3">
              <SelectableRow
                selected={isCashSelected}
                onSelect={setCashPayment}
                icon={<IconCash className="h-5 w-5" />}
                title="Barzahlung"
                subtitle={cashSubtitle}
              />
              <SelectableRow
                selected={!isCashSelected}
                onSelect={setCardPayment}
                icon={<IconCardTerminal className="h-5 w-5" />}
                title="Kartenzahlung"
                subtitle={cardSubtitle}
              />
            </div>

            {props.breakdown ? (
              <CheckoutPriceSummary
                breakdown={props.breakdown}
                deliveryZone={props.deliveryZone}
                compact
              />
            ) : null}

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
                . Beim Kauf von verderblichen Lebensmitteln ist kein Widerrufsrecht nach
                § 312g Abs. 2 Nr. 2 BGB. Preise inkl. gesetzlicher MwSt.
              </span>
            </label>
            {fieldErrors.legal ? (
              <p className="text-sm font-medium text-red-800">{fieldErrors.legal}</p>
            ) : null}
            {props.submitError ? (
              <p className="text-sm font-medium text-red-800">{props.submitError}</p>
            ) : null}
            <div className="hidden" aria-hidden>
              <input
                tabIndex={-1}
                autoComplete="off"
                value={props.honeypot}
                onChange={(e) => props.setHoneypot(e.target.value)}
              />
            </div>
          </div>
        ) : null}
      </StepPanel>
    </OrderingSlideSheet>
  );
}