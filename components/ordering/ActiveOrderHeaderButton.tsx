"use client";

import Link from "next/link";
import { IconPickup } from "@/components/ordering/ordering-icons";
import { useActiveOrderIndicator } from "@/components/ordering/use-active-order-indicator";
import { activeOrderTrackingHref } from "@/lib/ordering/active-order-pill";

export type ActiveOrderHeaderTone = "site-hero" | "site-light" | "ordering";

function toneClasses(tone: ActiveOrderHeaderTone): string {
  switch (tone) {
    case "site-hero":
      return "border-white/40 bg-white/12 text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)] hover:bg-white/20 focus-visible:outline-white";
    case "site-light":
      return "border-brand-gold-border/90 bg-surface text-brand-gold-ink shadow-sm hover:bg-brand-gold-soft/80 focus-visible:outline-brand-wine";
    case "ordering":
      return "border-brand-gold-border/90 bg-surface text-brand-gold-ink shadow-sm hover:border-brand-gold-border hover:bg-brand-gold-soft/90 focus-visible:outline-brand-wine/40";
    default: {
      const exhaustive: never = tone;
      return exhaustive;
    }
  }
}

function iconWrapClass(tone: ActiveOrderHeaderTone): string {
  switch (tone) {
    case "site-hero":
      return "flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/15 text-white";
    case "site-light":
    case "ordering":
      return "flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-wine/90 text-brand-gold-soft";
    default: {
      const exhaustive: never = tone;
      return exhaustive;
    }
  }
}

function BagIcon({ tone }: { tone: ActiveOrderHeaderTone }) {
  return (
    <span className={iconWrapClass(tone)}>
      <IconPickup className="h-4 w-4" aria-hidden />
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
    "inline-flex max-w-full min-h-[44px] shrink-0 touch-manipulation items-center justify-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs font-medium transition active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 sm:px-3 lg:px-3 lg:py-2 lg:text-sm";

  const aria = `Aktuelle Bestellung ${order.orderNumber} anzeigen`;

  if (responsiveLayout) {
    return (
      <Link href={href} className={`${base} ${toneClasses(tone)} ${className}`} aria-label={aria}>
        <span className="flex min-w-0 items-center gap-1.5 lg:hidden">
          <BagIcon tone={tone} />
          <span className="max-w-[5.25rem] truncate font-semibold tracking-tight sm:max-w-[6rem]">
            Bestellung
          </span>
        </span>
        <span className="hidden min-w-0 items-center gap-1.5 lg:flex">
          <BagIcon tone={tone} />
          <span className="min-w-0 text-left leading-tight">
            <span className="block truncate font-semibold tracking-tight">Bestellung</span>
            <span className="block truncate text-xs font-medium opacity-80">
              {order.orderNumber}
            </span>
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
          <BagIcon tone={tone} />
          <span className="max-w-[5.25rem] truncate font-semibold tracking-tight sm:max-w-[6rem]">
            Bestellung
          </span>
        </>
      ) : (
        <>
          <BagIcon tone={tone} />
          <span className="min-w-0 text-left leading-tight">
            <span className="block truncate font-semibold tracking-tight">Bestellung</span>
            <span className="block truncate text-xs font-medium opacity-80">
              {order.orderNumber}
            </span>
          </span>
        </>
      )}
    </Link>
  );
}