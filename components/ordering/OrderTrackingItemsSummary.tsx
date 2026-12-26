"use client";

import { formatPriceCentsDe } from "@/lib/format";
export type OrderTrackingItem = {
  name: string;
  itemNumber: string | null;
  unitPriceCents: number;
  quantity: number;
  note: string | null;
  modifiers: { group: string; option: string; priceCents: number }[];
};

type Props = {
  items: OrderTrackingItem[];
  subtotalCents: number;
  deliveryFeeCents: number;
  totalCents: number;
  paymentLabel: string;
  paymentMethod: string;
  paymentStatus: string | null;
};

function customerPaymentMethodLabel(method: string): string {
  switch (method) {
    case "paypal":
      return "PayPal / Karte";
    case "cash":
      return "Bar";
    case "card":
      return "Karte";
    default:
      return method;
  }
}

function paymentStatusBadge(
  method: string,
  status: string | null,
): { label: string; tone: "success" | "warning" | "danger" | "neutral" } | null {
  const s = status ?? "unpaid";
  if (s === "refunded") return { label: "Erstattet", tone: "neutral" };
  if (s === "partially_refunded") return { label: "Teilerstattet", tone: "neutral" };
  if (method !== "paypal") return null;
  if (s === "paid") return { label: "Bezahlt", tone: "success" };
  if (s === "pending") return { label: "Zahlung ausstehend", tone: "warning" };
  if (s === "failed") return { label: "Zahlung fehlgeschlagen", tone: "danger" };
  return null;
}

const BADGE_CLASS: Record<
  NonNullable<ReturnType<typeof paymentStatusBadge>>["tone"],
  string
> = {
  success: "bg-status-success-bg text-status-success-text ring-1 ring-status-success-border",
  warning: "bg-status-warning-bg text-status-warning-text ring-1 ring-status-warning-border",
  danger: "bg-status-danger-bg text-status-danger-text ring-1 ring-status-danger-border",
  neutral: "bg-status-neutral-bg text-status-neutral-text ring-1 ring-status-neutral-border",
};

export function OrderTrackingItemsSummary({
  items,
  subtotalCents,
  deliveryFeeCents,
  totalCents,
  paymentLabel,
  paymentMethod,
  paymentStatus,
}: Props) {
  const badge = paymentStatusBadge(paymentMethod, paymentStatus);
  const methodLabel = customerPaymentMethodLabel(paymentMethod);

  return (
    <section aria-labelledby="tracking-items-heading" className="min-w-0">
      <h2
        id="tracking-items-heading"
        className="font-serif text-xl font-medium text-ink sm:text-2xl"
      >
        Deine Bestellung
      </h2>

      <ul className="mt-4 divide-y divide-border border-y border-border">
        {items.map((item, idx) => {
          const lineTotal = item.unitPriceCents * item.quantity;
          return (
            <li key={`${item.name}-${idx}`} className="flex gap-3 py-4 first:pt-4 last:pb-4">
              <span
                className="flex h-8 min-w-8 shrink-0 items-center justify-center rounded-md border border-brand-gold-border/60 bg-brand-gold-soft px-1.5 text-xs font-semibold tabular-nums text-brand-gold-ink"
                aria-hidden
              >
                {item.quantity}×
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex justify-between gap-3">
                  <p className="font-medium text-ink leading-snug">{item.name}</p>
                  <p className="shrink-0 text-sm font-medium tabular-nums text-ink">
                    {formatPriceCentsDe(lineTotal)}
                  </p>
                </div>
                {item.modifiers.length > 0 ? (
                  <ul className="mt-1.5 space-y-0.5 text-sm text-ink-muted">
                    {item.modifiers.map((m) => (
                      <li key={`${m.group}-${m.option}`}>
                        {m.group ? (
                          <span>
                            {m.group}: {m.option}
                            {m.priceCents > 0
                              ? ` · ${formatPriceCentsDe(m.priceCents)}`
                              : ""}
                          </span>
                        ) : (
                          <span>
                            + {m.option}
                            {m.priceCents > 0
                              ? ` · ${formatPriceCentsDe(m.priceCents)}`
                              : ""}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                ) : null}
                {item.note?.trim() ? (
                  <p className="mt-1.5 text-sm text-ink-muted">
                    Notiz: {item.note.trim()}
                  </p>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>

      <dl className="mt-4 space-y-2 text-sm text-ink-secondary">
        <div className="flex justify-between gap-4">
          <dt>Zwischensumme</dt>
          <dd className="tabular-nums">{formatPriceCentsDe(subtotalCents)}</dd>
        </div>
        {deliveryFeeCents > 0 ? (
          <div className="flex justify-between gap-4">
            <dt>Liefergebühr</dt>
            <dd className="tabular-nums">{formatPriceCentsDe(deliveryFeeCents)}</dd>
          </div>
        ) : null}
        <div className="flex justify-between gap-4 border-t border-border pt-3 text-base font-semibold text-ink">
          <dt>Gesamtbetrag</dt>
          <dd className="tabular-nums">{formatPriceCentsDe(totalCents)}</dd>
        </div>
      </dl>

      <h3 className="mt-6 text-xs font-semibold uppercase tracking-eyebrow-tight text-ink-muted">
        Zahlung
      </h3>
      <dl className="mt-2 space-y-2 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <dt className="text-ink-muted">Zahlungsart</dt>
          <dd className="font-medium text-ink">{methodLabel}</dd>
        </div>
        {badge ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <dt className="text-ink-muted">Status</dt>
            <dd>
              <span
                className={`inline-flex min-h-7 items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${BADGE_CLASS[badge.tone]}`}
              >
                {badge.label}
              </span>
            </dd>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <dt className="sr-only">Zahlungsdetails</dt>
            <dd className="text-right text-sm text-ink-secondary">{paymentLabel}</dd>
          </div>
        )}
      </dl>
    </section>
  );
}