"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { StoredCart } from "@/components/ordering/cart-types";
import {
  ORDERING_QTY_MINUS_BTN,
  ORDERING_QTY_PLUS_BTN,
} from "@/components/ordering/ordering-quantity-buttons";
import {
  CheckoutPriceSummary,
  ORDERING_FIELD_CLASS,
  ORDERING_TOUCH,
  ORDER_STEP_TITLES,
  ORDER_TOTAL_STEPS,
  SelectableRow,
  StepPanel,
  formatFeeLabel,
  orderingAllowedNow,
} from "@/components/ordering/ordering-checkout-shared";
import { OrderingSlideSheet } from "@/components/ordering/OrderingSlideSheet";
import {
  IconBack,
  IconCardTerminal,
  IconCash,
  IconClock,
  IconClose,
  IconDelivery,
  IconPickup,
} from "@/components/ordering/ordering-icons";

const SIDEBAR_QTY_BTN =
  "lg:h-11 lg:w-11 lg:text-xl max-lg:h-9 max-lg:w-9 max-lg:text-lg";
import { useIsLgUp } from "@/components/ordering/use-is-lg-up";
import { formatCartArticleCount } from "@/lib/ordering/cart-article-label";
import type { OrderingStorefrontPayload } from "@/lib/data/ordering-storefront";
import { formatPriceCentsDe } from "@/lib/format";
import type { OpenStatusResult } from "@/lib/open-status";
import type { CatalogMenuItem } from "@/lib/ordering/catalog";
import { findActiveDeliveryZoneForPostal } from "@/lib/ordering/delivery-zone-postal";
import type { CheckoutBreakdown } from "@/lib/ordering/pricing";
import { PayPalCheckoutButtons } from "@/components/ordering/PayPalCheckoutButtons";
import type {
  CheckoutPaymentMode,
  FulfillmentType,
  PlaceOrderInput,
} from "@/lib/ordering/types";

export type OrderingOrderCheckoutProps = {
  open: boolean;
  onRequestClose: () => void;
  cart: StoredCart;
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
  checkoutPaymentMode: CheckoutPaymentMode;
  setCheckoutPaymentMode: (v: CheckoutPaymentMode) => void;
  paypalClientId: string | null;
  cspNonce?: string;
  buildPlaceOrderBody: () => PlaceOrderInput;
  onPayPalPaid: (input: { publicToken: string; orderNumber: string }) => void;
  onPayPalInlineError: (message: string) => void;
  validateBeforePayPal: () => string | null;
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

export function OrderingOrderCheckout(props: OrderingOrderCheckoutProps) {
  const isLgUp = useIsLgUp();
  const variant: "sheet" | "sidebar" = isLgUp ? "sidebar" : "sheet";
  const scrollRef = useRef<HTMLDivElement>(null);
  const sheetWasOpenRef = useRef(false);
  const [step, setStep] = useState(1);
  const [slideDir, setSlideDir] = useState<1 | -1>(1);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [legalAccepted, setLegalAccepted] = useState(false);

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

  const deliveryBestellartSubtitle = useMemo(() => {
    const activeFees = props.deliveryZones
      .filter((z) => z.is_active)
      .map((z) => z.fee_cents);
    const eta = props.deliveryEtaMinutes;
    if (activeFees.length === 0) {
      return `Liefergebühr je nach PLZ · ca. ${eta} Min.`;
    }
    if (activeFees.every((fee) => fee === 0)) {
      return `Kostenlos · ca. ${eta} Min.`;
    }
    const minFee = Math.min(...activeFees);
    if (minFee > 0) {
      return `Liefergebühr je nach PLZ · ab ${formatFeeLabel(minFee)} · ca. ${eta} Min.`;
    }
    return `Liefergebühr je nach PLZ · ca. ${eta} Min.`;
  }, [props.deliveryZones, props.deliveryEtaMinutes]);

  useEffect(() => {
    if (variant === "sidebar") return;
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
    });
  }, [props.open, variant]);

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

  const handleBack = () => {
    goToStep(step - 1, -1);
  };

  const isCashSelected = props.checkoutPaymentMode === "cash";
  const onlineAvailable = Boolean(props.paypalClientId?.trim());
  const isOnlineSelected = props.checkoutPaymentMode === "online" && onlineAvailable;

  const handlePrimaryAction = () => {
    if (step === 1) {
      if (props.cart.lines.length === 0 || !canOrder) return;
      goToStep(2, 1);
      return;
    }
    if (step === 2) {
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
    if (isOnlineSelected) return;
    props.onSubmit();
  };

  const stepTitle = ORDER_STEP_TITLES[step - 1];

  const primaryDisabled =
    (step === 1 &&
      (props.cart.lines.length === 0 || !canOrder || props.cartHasFulfillmentConflict)) ||
    (step === 2 &&
      props.cart.fulfillment === "pickup" &&
      !props.pickupEnabled) ||
    (step === 2 &&
      props.cart.fulfillment === "delivery" &&
      !props.deliveryEnabled) ||
    (step === 5 &&
      !isOnlineSelected &&
      (props.submitting ||
        !props.breakdown?.checkoutReady ||
        props.cartHasFulfillmentConflict ||
        !legalAccepted));

  const primaryLabel =
    step < 5
      ? "Weiter"
      : isOnlineSelected
        ? "Online bezahlen"
        : props.submitting
          ? "Wird gesendet…"
          : props.breakdown
            ? `Zahlungspflichtig bestellen · ${formatPriceCentsDe(props.breakdown.displayTotalCents)}`
            : "Zahlungspflichtig bestellen";

  const progressPct = (step / ORDER_TOTAL_STEPS) * 100;
  const cartItemCount = props.cart.lines.reduce((s, l) => s + l.quantity, 0);
  const showCheckoutProgress =
    variant === "sheet" ||
    step > 1 ||
    (variant === "sidebar" && props.cart.lines.length > 0);

  const primaryButtonClass = `min-h-12 flex-1 rounded-full bg-red-900 px-3 py-3 text-sm font-semibold leading-tight text-amber-50 disabled:opacity-50 lg:min-h-[3.25rem] lg:text-base xl:text-lg ${ORDERING_TOUCH}`;

  const cashSubtitle =
    props.cart.fulfillment === "pickup"
      ? "Bei Abholung"
      : "Bei Lieferung";
  const onlineSubtitle = "PayPal oder Kredit- / Debitkarte";

  const header = (
    <div
      className={`relative z-10 shrink-0 touch-none overscroll-none border-b border-stone-200/70 bg-[#faf7f2] ${
        variant === "sheet"
          ? "px-3 pb-3 pt-[max(0.5rem,env(safe-area-inset-top,0px))] lg:px-4 lg:pt-4"
          : "px-4 pb-3 pt-4"
      }`}
    >
      {variant === "sheet" ? (
        <div
          className="pointer-events-none absolute inset-x-0 top-2 flex justify-center lg:hidden"
          aria-hidden
        >
          <div className="h-1 w-10 rounded-full bg-stone-300" />
        </div>
      ) : null}
      <div className={`flex items-start gap-3 ${variant === "sheet" ? "pt-4 lg:pt-0" : ""}`}>
        <div className="min-w-0 flex-1">
          {variant === "sidebar" && step === 1 ? (
            <div className="flex flex-wrap items-center gap-2 lg:gap-3">
              <h2
                id="ordering-order-checkout-title"
                className="font-serif text-xl font-medium text-stone-950 lg:text-2xl xl:text-[1.75rem]"
              >
                Warenkorb
              </h2>
              {cartItemCount > 0 ? (
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-950 lg:px-3 lg:py-1 lg:text-sm">
                  {formatCartArticleCount(cartItemCount)}
                </span>
              ) : null}
            </div>
          ) : null}
          {showCheckoutProgress ? (
            <>
              <p
                className={`text-xs font-medium text-stone-500 lg:text-sm ${
                  variant === "sidebar" && step === 1 ? "mt-2 lg:mt-3" : ""
                }`}
              >
                Schritt {step} von {ORDER_TOTAL_STEPS}
              </p>
              {variant === "sheet" || step > 1 ? (
                <p
                  id={variant === "sheet" ? "ordering-order-checkout-title" : undefined}
                  className="truncate font-serif text-lg font-medium text-stone-950 lg:text-xl"
                >
                  {stepTitle}
                </p>
              ) : null}
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-stone-200 lg:mt-2.5 lg:h-1.5">
                <div
                  className="h-full rounded-full bg-red-900 transition-[width] duration-200 ease-out motion-reduce:transition-none"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </>
          ) : null}
        </div>
        {variant === "sheet" ? (
          <button
            type="button"
            onClick={props.onRequestClose}
            aria-label="Schließen"
            className={`${ORDERING_TOUCH} inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-800 shadow-sm`}
          >
            <IconClose className="h-5 w-5" />
          </button>
        ) : null}
      </div>
    </div>
  );

  const hideFooterOnEmptyDesktop =
    variant === "sidebar" && step === 1 && props.cart.lines.length === 0;

  const sidebarStep1Summary =
    variant === "sidebar" && step === 1 && props.breakdown && props.cart.lines.length > 0;

  const hidePrimaryOnOnlinePay = step === 5 && isOnlineSelected;

  const footer = hideFooterOnEmptyDesktop ? null : step > 1 ? (
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={handleBack}
          className={`${ORDERING_TOUCH} inline-flex min-h-12 shrink-0 items-center gap-1.5 rounded-full border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-800`}
        >
          <IconBack className="h-4 w-4" />
          Zurück
        </button>
        {hidePrimaryOnOnlinePay ? null : (
          <button
            type="button"
            disabled={primaryDisabled}
            onClick={handlePrimaryAction}
            className={primaryButtonClass}
          >
            {primaryLabel}
          </button>
        )}
      </div>
    ) : sidebarStep1Summary ? (
      <div className="space-y-3">
        <dl className="space-y-1.5 text-sm lg:text-base">
          <div className="flex justify-between gap-3 text-stone-700">
            <dt>Zwischensumme</dt>
            <dd>{formatPriceCentsDe(props.breakdown!.subtotalCents)}</dd>
          </div>
          <div className="flex justify-between gap-3 text-lg font-semibold text-stone-950 lg:text-xl">
            <dt>Gesamt</dt>
            <dd>{formatPriceCentsDe(props.breakdown!.displayTotalCents)}</dd>
          </div>
        </dl>
        <button
          type="button"
          disabled={primaryDisabled}
          onClick={handlePrimaryAction}
          className={`${ORDERING_TOUCH} min-h-12 w-full rounded-full bg-red-900 px-4 py-3 text-sm font-semibold text-amber-50 disabled:opacity-50 lg:min-h-[3.25rem] lg:text-base xl:text-lg`}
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
    );

  const stepContent = (
    <StepPanel step={step} direction={slideDir}>
      {step === 1 ? (
        <div className="space-y-4 pb-2">
          {props.cart.lines.length === 0 ? (
            variant === "sidebar" ? (
              <div className="flex flex-col items-center py-8 text-center lg:py-10">
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-amber-100/90 text-red-900 lg:h-16 lg:w-16">
                  <IconPickup className="h-7 w-7 lg:h-8 lg:w-8" />
                </span>
                <p className="mt-4 font-serif text-lg text-stone-950 lg:text-xl">
                  Ihr Warenkorb ist noch leer
                </p>
                <p className="mt-2 max-w-[16rem] text-sm leading-relaxed text-stone-600 lg:max-w-none lg:text-base">
                  Wählen Sie Gerichte aus der Speisekarte links und legen Sie sie
                  hier ab.
                </p>
              </div>
            ) : (
              <p className="text-sm text-stone-600">Noch keine Gerichte im Warenkorb.</p>
            )
          ) : (
            <ul className="space-y-0 text-sm lg:text-base">
              {props.cart.lines.map((line) => {
                const item = props.itemsById.get(line.menuItemId);
                if (!item) return null;
                const unit = pricedByItemId.get(line.menuItemId);
                const lineTotal =
                  unit !== undefined ? unit * line.quantity : null;
                return (
                  <li
                    key={line.key}
                    className="border-b border-stone-200/80 py-3 last:border-b-0 lg:py-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-stone-950 lg:text-base xl:text-[17px]">
                          {item.name}
                        </p>
                        {unit !== undefined ? (
                          <p className="mt-0.5 text-xs text-stone-500 lg:text-sm">
                            {formatPriceCentsDe(unit)} · {line.quantity}×
                          </p>
                        ) : null}
                        {lineTotal !== null ? (
                          <p className="mt-1 font-semibold text-red-900 lg:text-base">
                            {formatPriceCentsDe(lineTotal)}
                          </p>
                        ) : null}
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5 lg:gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            props.onUpdateLine(line.key, line.quantity - 1)
                          }
                          className={`${ORDERING_QTY_MINUS_BTN} ${variant === "sidebar" ? SIDEBAR_QTY_BTN : ""}`}
                          aria-label="Menge verringern"
                        >
                          −
                        </button>
                        <span className="w-7 text-center font-semibold tabular-nums lg:w-9 lg:text-lg">
                          {line.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            props.onUpdateLine(line.key, line.quantity + 1)
                          }
                          className={`${ORDERING_QTY_PLUS_BTN} ${variant === "sidebar" ? SIDEBAR_QTY_BTN : ""}`}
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
          {props.breakdown &&
          props.cart.lines.length > 0 &&
          !(variant === "sidebar" && step === 1) ? (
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

      {step === 2 ? (
        <div className="space-y-3 pb-2">
          {props.pickupEnabled ? (
            <SelectableRow
              selected={props.cart.fulfillment === "pickup"}
              onSelect={() => props.onFulfillment("pickup")}
              icon={<IconPickup className="h-5 w-5" />}
              title="Abholung"
              subtitle={`Kostenlos · ca. ${props.pickupEtaMinutes} Min.`}
            />
          ) : null}
          {props.deliveryEnabled ? (
            <SelectableRow
              selected={props.cart.fulfillment === "delivery"}
              onSelect={() => props.onFulfillment("delivery")}
              icon={<IconDelivery className="h-5 w-5" />}
              title="Lieferung"
              subtitle={deliveryBestellartSubtitle}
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

      {step === 3 ? (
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

      {step === 4 ? (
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

      {step === 5 ? (
        <div className="space-y-4 pb-2">
          <div className="space-y-3">
            <SelectableRow
              selected={isCashSelected}
              onSelect={() => props.setCheckoutPaymentMode("cash")}
              icon={<IconCash className="h-5 w-5" />}
              title="Barzahlung"
              subtitle={cashSubtitle}
            />
            {onlineAvailable ? (
              <SelectableRow
                selected={isOnlineSelected}
                onSelect={() => props.setCheckoutPaymentMode("online")}
                icon={<IconCardTerminal className="h-5 w-5" />}
                title="Online bezahlen (PayPal / Kreditkarte)"
                subtitle={onlineSubtitle}
              />
            ) : null}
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
          {isOnlineSelected && props.paypalClientId ? (
            <PayPalCheckoutButtons
              paypalClientId={props.paypalClientId}
              cspNonce={props.cspNonce}
              disabled={
                !legalAccepted ||
                props.submitting ||
                !props.breakdown?.checkoutReady ||
                props.cartHasFulfillmentConflict
              }
              buildPlaceOrderBody={props.buildPlaceOrderBody}
              validateBeforeCreate={props.validateBeforePayPal}
              onPaid={props.onPayPalPaid}
              onInlineError={props.onPayPalInlineError}
            />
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
  );

  if (variant === "sidebar") {
    return (
      <aside
        className="sticky top-4 z-10 hidden min-h-[min(420px,calc(100dvh-2rem))] max-h-[calc(100dvh-2rem)] w-full min-w-0 flex-col self-start overflow-hidden rounded-2xl border border-stone-200/80 bg-[#faf7f2] shadow-[0_10px_40px_rgba(28,25,23,0.08)] lg:flex xl:rounded-3xl"
        aria-label="Warenkorb und Kasse"
      >
        {header}
        <div
          ref={scrollRef}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-3 lg:px-5 lg:pt-4"
        >
          {stepContent}
        </div>
        {footer ? (
          <div className="shrink-0 border-t border-stone-200/80 bg-[#faf7f2] px-4 py-3 lg:px-5 lg:py-4">
            {footer}
          </div>
        ) : null}
      </aside>
    );
  }

  return (
    <OrderingSlideSheet
      open={props.open}
      onRequestClose={props.onRequestClose}
      labelledBy="ordering-order-checkout-title"
      header={header}
      footer={footer}
      bodyRef={scrollRef}
    >
      {stepContent}
    </OrderingSlideSheet>
  );
}