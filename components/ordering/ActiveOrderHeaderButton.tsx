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
      return "border-amber-200/90 bg-white text-amber-950 shadow-sm hover:bg-amber-50/80 focus-visible:outline-red-900";
    case "ordering":
      return "border-amber-200/90 bg-white text-amber-950 shadow-sm hover:border-amber-300 hover:bg-amber-50/90 focus-visible:outline-red-900/40";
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
      return "flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-red-900/90 text-amber-50";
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
            <span className="block truncate text-[0.7rem] font-medium opacity-80 lg:text-xs">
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
            <span className="block truncate text-[0.7rem] font-medium opacity-80 sm:text-xs">
              {order.orderNumber}
            </span>
          </span>
        </>
      )}
    </Link>
  );
}