"use client";

import { IconBack } from "@/components/ordering/ordering-icons";
import {
  ORDERING_CHECKOUT_FOOTER_ROW,
  ORDERING_CHECKOUT_PRIMARY_BTN_CLASS,
  ORDERING_TOUCH,
  StepPanel,
} from "@/components/ordering/ordering-checkout-shared";
import { useReservationCheckout } from "@/components/ordering/use-reservation-checkout";
import {
  ReservationStepConfirm,
  ReservationStepContact,
  ReservationStepDateTime,
} from "@/components/ordering/reservation-flow-sections";
import type { OrderingReservationRestaurant } from "@/lib/data/ordering-storefront";
import type { HoursRow } from "@/lib/ordering/hours";
import { RESERVATION_FORM_ID } from "@/lib/public/reservation-request";
import { cn } from "@/lib/cn";

const PUBLIC_RESERVATION_BACK_BTN = cn(
  ORDERING_TOUCH,
  "inline-flex min-h-12 w-full shrink-0 items-center justify-center gap-1.5 rounded-full border border-white/25 bg-black/20 px-4 text-sm font-semibold text-white",
  "@min-[29rem]:w-auto @min-[29rem]:justify-start",
);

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
  const checkout = useReservationCheckout({
    hours,
    slotIntervalMinutes,
    restaurant,
    customerName,
    customerPhone,
    customerEmail,
    initializeOnMount: true,
  });

  const {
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
    reservationError,
    reservationResult,
    reservationDateOptions,
    reservationTimeOptions,
    handleBack,
    handlePrimaryAction,
    resetForm,
    totalSteps,
    stepTitle,
    primaryDisabled,
    primaryLabel,
    progressPct,
    showFooter,
    restaurantAddressLine,
  } = checkout;

  const titleId = "public-reservation-form-title";
  const formTone = "dark" as const;

  return (
    <div
      id={RESERVATION_FORM_ID}
      tabIndex={-1}
      className={cn(
        "scroll-mt-header outline-none",
        "rounded-[1.75rem] border border-white/15 bg-black/30 text-white shadow-[0_24px_64px_rgba(0,0,0,0.45)] backdrop-blur-md",
        "ring-1 ring-white/10 focus-visible:ring-2 focus-visible:ring-amber-200/60",
        className,
      )}
      aria-labelledby={titleId}
    >
      <div className="border-b border-white/15 px-5 py-5 sm:px-7 sm:py-6">
        <p className="text-xs font-medium text-stone-300">
          Schritt {step} von {totalSteps}
        </p>
        <h3
          id={titleId}
          className="mt-1 font-serif text-xl font-medium text-white sm:text-2xl"
        >
          {stepTitle}
        </h3>
        <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/15">
          <div
            className="h-full rounded-full bg-brand-wine transition-[width] duration-200 ease-out motion-reduce:transition-none"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      <div
        ref={scrollRef}
        className="max-h-[min(70vh,36rem)] overflow-y-auto px-5 py-5 sm:px-7 sm:py-6"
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
              tone={formTone}
            />
          ) : null}

          {step === 2 ? (
            <ReservationStepContact
              customerName={customerName}
              setCustomerName={setCustomerName}
              customerPhone={customerPhone}
              setCustomerPhone={setCustomerPhone}
              customerEmail={customerEmail}
              setCustomerEmail={setCustomerEmail}
              notes={reservationNotes}
              setNotes={setReservationNotes}
              legalAccepted={legalAccepted}
              setLegalAccepted={setLegalAccepted}
              fieldErrors={fieldErrors}
              submitError={reservationError}
              tone={formTone}
            />
          ) : null}

          {step === 3 && reservationResult ? (
            <ReservationStepConfirm
              reservation={reservationResult}
              restaurantName={restaurant.name}
              addressLine={restaurantAddressLine}
              telHref={telHref}
              phone={restaurant.phone}
              onDone={resetForm}
              tone={formTone}
            />
          ) : null}
        </StepPanel>
      </div>

      {showFooter ? (
        <div className="border-t border-white/15 px-5 py-4 sm:px-7 sm:pb-6">
          {step > 1 ? (
            <div className={ORDERING_CHECKOUT_FOOTER_ROW}>
              <button
                type="button"
                onClick={handleBack}
                className={PUBLIC_RESERVATION_BACK_BTN}
              >
                <IconBack className="h-4 w-4" />
                Zurück
              </button>
              <button
                type="button"
                disabled={primaryDisabled}
                onClick={handlePrimaryAction}
                className={ORDERING_CHECKOUT_PRIMARY_BTN_CLASS}
              >
                {primaryLabel}
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={primaryDisabled}
              onClick={handlePrimaryAction}
              className={`${ORDERING_TOUCH} min-h-12 w-full rounded-full bg-brand-wine px-4 py-3 text-sm font-semibold text-brand-gold-soft disabled:opacity-50`}
            >
              {primaryLabel}
            </button>
          )}
        </div>
      ) : null}
    </div>
  );
}