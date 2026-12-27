"use client";

import type { ReactNode } from "react";
import type { OrderingStorefrontPayload } from "@/lib/data/ordering-storefront";
import { formatPriceCentsDe } from "@/lib/format";
import type { OpenStatusResult } from "@/lib/open-status";
import type { CheckoutBreakdown } from "@/lib/ordering/pricing";

export const ORDERING_TOUCH = "touch-manipulation";

/** Stacked primary-over-back in narrow containers (phones, desktop cart sidebar); row from ~29rem container width. */
export const ORDERING_CHECKOUT_FOOTER_ROW =
  "@container flex w-full flex-col-reverse items-stretch gap-2.5 @min-[29rem]:flex-row @min-[29rem]:items-center";

export const ORDERING_CHECKOUT_BACK_BTN_CLASS = `${ORDERING_TOUCH} inline-flex min-h-12 w-full shrink-0 items-center justify-center gap-1.5 rounded-full border border-border bg-surface px-4 text-sm font-semibold text-ink @min-[29rem]:w-auto @min-[29rem]:justify-start`;

export const ORDERING_CHECKOUT_PRIMARY_BTN_CLASS = `${ORDERING_TOUCH} min-h-12 w-full whitespace-nowrap rounded-full bg-brand-wine px-3 py-3 text-sm font-semibold text-brand-gold-soft disabled:opacity-50 @min-[29rem]:min-w-0 @min-[29rem]:flex-1 lg:min-h-[3.25rem] lg:text-base xl:text-lg`;

export const ORDERING_FIELD_CLASS =
  "mt-1 w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-base text-ink shadow-sm outline-none transition-[border-color,box-shadow] focus:border-brand-wine focus:ring-2 focus:ring-brand-wine/20 sm:text-sm";

export const ORDER_STEP_TITLES = [
  "Warenkorb",
  "Bestellart",
  "Deine Daten",
  "Termin",
  "Zahlungsart",
] as const;

export const ORDER_TOTAL_STEPS = 5;

export function formatFeeLabel(cents: number): string {
  return cents === 0 ? "Kostenlos" : formatPriceCentsDe(cents);
}

export function orderingAllowedNow(
  openStatus: OpenStatusResult,
  allowPreorders: boolean,
): boolean {
  return openStatus.state === "open" || allowPreorders;
}

export function CustomRadio({ selected }: { selected: boolean }) {
  return (
    <span
      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
        selected ? "border-brand-wine" : "border-border-strong"
      }`}
      aria-hidden
    >
      {selected ? <span className="h-2.5 w-2.5 rounded-full bg-brand-wine" /> : null}
    </span>
  );
}

export function SelectableRow({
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
      className={`${ORDERING_TOUCH} flex w-full items-center gap-3.5 rounded-xl border bg-surface px-4 py-3.5 text-left transition-colors ${
        selected
          ? "border-brand-wine ring-1 ring-brand-wine/20"
          : "border-border hover:border-border-strong"
      }`}
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-muted text-brand-wine">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-ink">{title}</span>
        <span className="mt-0.5 block text-sm text-ink-muted">{subtitle}</span>
      </span>
      <CustomRadio selected={selected} />
    </button>
  );
}

export function CheckoutPriceSummary({
  breakdown,
  deliveryZone,
  compact = false,
}: {
  breakdown: CheckoutBreakdown;
  deliveryZone: OrderingStorefrontPayload["deliveryZones"][0] | null;
  compact?: boolean;
}) {
  return (
    <dl className={`space-y-1 text-sm ${compact ? "" : "border-t border-border pt-3"}`}>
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
          <dd className="text-right text-ink-muted">
            {deliveryZone
              ? `ca. ${formatFeeLabel(deliveryZone.fee_cents)} (nach PLZ)`
              : "wird nach PLZ berechnet"}
          </dd>
        </div>
      ) : null}
      {breakdown.deliveryFeeState.kind === "unavailable" ? (
        <div className="flex justify-between gap-3">
          <dt>Liefergebühr</dt>
          <dd className="text-right font-medium text-brand-wine">PLZ nicht im Liefergebiet</dd>
        </div>
      ) : null}
      {breakdown.deliveryFeeState.kind === "fee" ? (
        <div className="flex justify-between gap-3">
          <dt>Liefergebühr</dt>
          <dd>{formatFeeLabel(breakdown.deliveryFeeState.cents)}</dd>
        </div>
      ) : null}
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-t border-border pt-2 font-semibold text-ink">
        <dt>Gesamt</dt>
        <dd className="text-right">
          {formatPriceCentsDe(breakdown.displayTotalCents)}
          {breakdown.displayTotalHint ? (
            <span className="ml-1 text-xs font-normal text-ink-muted">
              {breakdown.displayTotalHint}
            </span>
          ) : null}
        </dd>
      </div>
    </dl>
  );
}

export function StepPanel({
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