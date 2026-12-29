"use client";
import { ShareButton } from "@/components/public/ShareButton";

import Link from "next/link";
import type { ReactNode } from "react";
import { ActiveOrderHeaderButton } from "@/components/ordering/ActiveOrderHeaderButton";
import { IconBack } from "@/components/ordering/ordering-icons";
import { getHeaderBrand } from "@/lib/brand-name";
import type { OpenStatusResult } from "@/lib/open-status";

const ORDERING_TOUCH = "touch-manipulation";

function orderingStatusPublicLabel(status: OpenStatusResult) {
  switch (status.state) {
    case "open":
      return "Geöffnet";
    case "closed":
      return "Geschlossen";
    case "unknown":
      return "Öffnungszeiten";
    default: {
      const exhaustive: never = status;
      return exhaustive;
    }
  }
}

function orderingStatusTone(status: OpenStatusResult) {
  switch (status.state) {
    case "open":
      return {
        text: "text-status-success-text",
        ping: "bg-status-success-border",
        dot: "bg-status-success-text",
      };
    case "closed":
      return {
        text: "text-status-danger-text",
        ping: "bg-status-danger-border",
        dot: "bg-status-danger-solid",
      };
    case "unknown":
      return {
        text: "text-status-warning-text",
        ping: "bg-status-warning-border",
        dot: "bg-status-warning-text",
      };
    default: {
      const exhaustive: never = status;
      return exhaustive;
    }
  }
}

export function OrderingHeaderStatus({
  status,
  className = "",
}: {
  status: OpenStatusResult;
  className?: string;
}) {
  const tone = orderingStatusTone(status);
  const label = orderingStatusPublicLabel(status);

  return (
    <p
      className={`inline-flex min-w-0 shrink-0 items-center gap-2 text-xs font-semibold tracking-tight sm:text-sm ${tone.text} ${className}`}
      role="status"
    >
      <span className="relative inline-flex h-2.5 w-2.5 shrink-0" aria-hidden>
        <span
          className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 motion-reduce:animate-none ${tone.ping}`}
        />
        <span
          className={`relative inline-flex h-2.5 w-2.5 rounded-full ${tone.dot}`}
        />
      </span>
      <span className="min-w-0 truncate">{label}</span>
    </p>
  );
}

export function OrderingStorefrontHeader({
  openStatus,
  sticky = false,
  bottomSlot,
  srTitle,
  shareMenu = false,
}: {
  openStatus: OpenStatusResult;
  /** Pin header while scrolling (tracking page). */
  sticky?: boolean;
  /** Row below brand row (e.g. mobile menu search on /bestellen). */
  bottomSlot?: ReactNode;
  srTitle?: string;
  shareMenu?: boolean;
}) {
  const brand = getHeaderBrand();

  return (
    <header
      className={
        (sticky
          ? "sticky top-0 pt-[env(safe-area-inset-top,0px)]"
          : "relative") + " z-20 border-b border-border bg-background"
      }
    >
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6 lg:max-w-none lg:px-8 xl:px-10 2xl:px-14">
        {srTitle ? <h1 className="sr-only">{srTitle}</h1> : null}
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/"
            aria-label="Zur Startseite"
            className={`${ORDERING_TOUCH} group flex min-w-0 items-center gap-2.5 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-wine/40 sm:gap-3`}
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-ink-secondary shadow-sm transition group-hover:border-border-strong group-active:bg-surface-muted">
              <IconBack className="h-5 w-5" />
            </span>
            <span className="min-w-0">
              <span className="block font-serif text-xl font-semibold leading-none tracking-tight text-brand-gold-ink sm:text-2xl">
                {brand.lead}
              </span>
              <span className="mt-1 block truncate font-serif text-xs italic leading-none text-ink-muted sm:text-sm">
                {brand.sub}
              </span>
            </span>
          </Link>

          <div className="flex min-w-0 shrink-0 items-center justify-end gap-2">
            {shareMenu && <ShareButton menu />}
            <OrderingHeaderStatus status={openStatus} />
            <ActiveOrderHeaderButton
              tone="ordering"
              className="max-lg:!hidden"
            />
          </div>
        </div>

        {bottomSlot}
      </div>
    </header>
  );
}