"use client";

import type { ReactNode } from "react";
import { luxuryHeroOutlineBtnClass } from "@/components/public/luxury/styles";
import { scrollToReservationForm } from "@/lib/public/reservation-request";
import { cn } from "@/lib/cn";

export function LuxuryReserveButton({
  className,
  children = "Tisch reservieren",
}: {
  className?: string;
  children?: ReactNode;
}) {
  return (
    <button
      type="button"
      className={cn(luxuryHeroOutlineBtnClass, className)}
      onClick={() => scrollToReservationForm()}
    >
      {children}
    </button>
  );
}