"use client";

import { luxuryBtnGoldClass } from "@/components/public/luxury/styles";
import { openReservationModal } from "@/lib/public/reservation-request";
import { cn } from "@/lib/cn";
import type { ReactNode } from "react";

function ArrowIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      aria-hidden
      className="h-3.5 w-3.5"
    >
      <path d="M7 17 17 7M9 7h8v8" />
    </svg>
  );
}

export function LuxuryReservePillButton({
  className,
  children = "Tisch reservieren",
}: {
  className?: string;
  children?: ReactNode;
}) {
  return (
    <button
      type="button"
      className={cn(
        luxuryBtnGoldClass,
        "rounded-full uppercase tracking-[0.12em]",
        className,
      )}
      onClick={() => openReservationModal()}
    >
      <span>{children}</span>
      <ArrowIcon />
    </button>
  );
}