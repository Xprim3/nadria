"use client";

import Link from "next/link";
import { IconPickup } from "@/components/ordering/ordering-icons";
import { useActiveOrderIndicator } from "@/components/ordering/use-active-order-indicator";
import { activeOrderTrackingHref } from "@/lib/ordering/active-order-pill";

export type ActiveOrderHeaderTone = "site-hero" | "site-light" | "ordering";

const pillSurfaceClass =
  "border-brand-gold-border bg-brand-wine text-brand-gold-soft shadow-md ring-1 ring-brand-gold-border/35 hover:bg-brand-wine-hover focus-visible:outline-brand-gold";

function toneClasses(tone: ActiveOrderHeaderTone): string {
  switch (tone) {
    case "site-hero":
    case "site-light":
    case "ordering":
      return pillSurfaceClass;
    default: {
      const exhaustive: never = tone;
      return exhaustive;
    }
  }
}

function ActiveOrderBagIcon() {
  return (
    <span className="relative inline-flex h-8 w-8 shrink-0 items-center justify-center" aria-hidden>
      <span className="pointer-events-none absolute inset-0 rounded-full bg-brand-gold/30 motion-reduce:animate-none motion-safe:animate-ping" />
      <span className="relative flex h-8 w-8 items-center justify-center rounded-full border border-brand-gold-border/90 bg-brand-wine-deep text-brand-gold">
        <IconPickup className="h-4 w-4" />
      </span>
      <span className="pointer-events-none absolute -top-0.5 -right-0.5 inline-flex h-2.5 w-2.5">
        <span className="absolute inline-flex h-full w-full rounded-full bg-brand-gold opacity-75 motion-reduce:animate-none motion-safe:animate-ping" />
        <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-brand-gold" />
      </span>
    </span>
  );
}

export function ActiveOrderHeaderButton({
  tone,
  compact = false,
  responsiveLayout = false,
  className = "",
}: {
  tone: ActiveOrderHeaderTone;
  /** Smaller label (icon + „Bestellung“) without order number. */
  compact?: boolean;
  /** Compact on small screens; full label with order number from `lg` upward. */
  responsiveLayout?: boolean;
  className?: string;
}) {
  const { visible, order } = useActiveOrderIndicator();

  if (!visible || !order) {
    return null;
  }

  const href = activeOrderTrackingHref(order.token);
  const base =
    "inline-flex max-w-full min-h-[44px] shrink-0 touch-manipulation items-center justify-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs font-semibold transition active:scale-95 motion-reduce:active:scale-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 sm:px-3 lg:px-3 lg:py-2 lg:text-sm";

  const aria = `Aktuelle Bestellung ${order.orderNumber} anzeigen`;
  const orderNumberClass = "block truncate text-xs font-medium text-brand-gold-soft/85";

  if (responsiveLayout) {
    return (
      <Link href={href} className={`${base} ${toneClasses(tone)} ${className}`} aria-label={aria}>
        <span className="flex min-w-0 items-center gap-1.5 lg:hidden">
          <ActiveOrderBagIcon />
          <span className="max-w-[5.25rem] truncate tracking-tight sm:max-w-[6rem]">Bestellung</span>
        </span>
        <span className="hidden min-w-0 items-center gap-1.5 lg:flex">
          <ActiveOrderBagIcon />
          <span className="min-w-0 text-left leading-tight">
            <span className="block truncate tracking-tight">Bestellung</span>
            <span className={orderNumberClass}>{order.orderNumber}</span>
          </span>
        </span>
      </Link>
    );
  }

  const layout = compact ? "compact" : "full";
  const compactPadding = compact ? "" : "lg:py-2 lg:text-sm";

  return (
    <Link
      href={href}
      className={`${base} ${compactPadding} ${toneClasses(tone)} ${className}`}
      aria-label={aria}
    >
      {layout === "compact" ? (
        <>
          <ActiveOrderBagIcon />
          <span className="max-w-[5.25rem] truncate tracking-tight sm:max-w-[6rem]">Bestellung</span>
        </>
      ) : (
        <>
          <ActiveOrderBagIcon />
          <span className="min-w-0 text-left leading-tight">
            <span className="block truncate tracking-tight">Bestellung</span>
            <span className={orderNumberClass}>{order.orderNumber}</span>
          </span>
        </>
      )}
    </Link>
  );
}