"use client";

import type { ReactNode } from "react";
import { luxuryBtnOutlineClass } from "@/components/public/luxury/styles";
import { requestReservationModal } from "@/lib/public/reservation-request";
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
      className={cn(luxuryBtnOutlineClass, className)}
      onClick={() => requestReservationModal()}
    >
      {children}
    </button>
  );
}