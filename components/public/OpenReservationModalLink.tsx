"use client";

import { openReservationModal } from "@/lib/public/reservation-request";
import { cn } from "@/lib/cn";
import type { ReactNode } from "react";

export function OpenReservationModalLink({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className={cn("cursor-pointer border-0 bg-transparent p-0 text-inherit", className)}
      onClick={() => openReservationModal()}
    >
      {children}
    </button>
  );
}