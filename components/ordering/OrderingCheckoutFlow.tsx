"use client";

import { OrderingSlideSheet } from "@/components/ordering/OrderingSlideSheet";
import {
  ReservationStepConfirm,
  ReservationStepContact,
  ReservationStepDateTime,
} from "@/components/ordering/reservation-flow-sections";
import { IconBack, IconClose } from "@/components/ordering/ordering-icons";
import {
  ORDERING_CHECKOUT_BACK_BTN_CLASS,
  ORDERING_CHECKOUT_FOOTER_ROW,
  ORDERING_CHECKOUT_PRIMARY_BTN_CLASS,
  ORDERING_TOUCH,
  StepPanel,
} from "@/components/ordering/ordering-checkout-shared";
import { useReservationCheckout } from "@/components/ordering/use-reservation-checkout";
import type { OrderingStorefrontPayload } from "@/lib/data/ordering-storefront";
import type { HoursRow } from "@/lib/ordering/hours";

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
  const checkout = useReservationCheckout({
    hours: props.hours,
    slotIntervalMinutes: props.slotIntervalMinutes,
    restaurant: props.restaurant,
    customerName: props.customerName,
    customerPhone: props.customerPhone,
    customerEmail: props.customerEmail,
    active: props.open,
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
    totalSteps,
    stepTitle,
    primaryDisabled,
    primaryLabel,
    progressPct,
    showFooter,
    restaurantAddressLine,
  } = checkout;

  const header = (
    <div className="relative z-10 shrink-0 touch-none overscroll-none border-b border-border bg-background px-3 pb-3 pt-[max(0.5rem,env(safe-area-inset-top,0px))] lg:px-4 lg:pt-4">
      <div
        className="pointer-events-none absolute inset-x-0 top-2 flex justify-center lg:hidden"
        aria-hidden
      >
        <div className="h-1 w-10 rounded-full bg-surface-muted" />
      </div>
      <div className="flex items-start gap-3 pt-4 lg:pt-0">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-ink-muted">
            Schritt {step} von {totalSteps}
          </p>
          <h2
            id="ordering-reservation-checkout-title"
            className="truncate font-serif text-lg font-medium text-ink"
          >
            {stepTitle}
          </h2>
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-surface-muted">
            <div
              className="h-full rounded-full bg-brand-wine transition-[width] duration-200 ease-out motion-reduce:transition-none"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
        <button
          type="button"
          onClick={props.onRequestClose}
          aria-label="Schließen"
          className={`${ORDERING_TOUCH} inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-ink shadow-sm`}
        >
          <IconClose className="h-5 w-5" />
        </button>
      </div>
    </div>
  );

  const footer = showFooter ? (
    step > 1 ? (
      <div className={ORDERING_CHECKOUT_FOOTER_ROW}>
        <button
          type="button"
          onClick={handleBack}
          className={ORDERING_CHECKOUT_BACK_BTN_CLASS}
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