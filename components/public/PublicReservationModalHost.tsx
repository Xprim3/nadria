"use client";

import { HomeReservationModal } from "@/components/public/HomeReservationModal";
import type { OrderingReservationRestaurant } from "@/lib/data/ordering-storefront";
import type { HoursRow } from "@/lib/ordering/hours";
import {
  OPEN_RESERVATION_EVENT,
  RESERVATION_FORM_ID,
  RESERVATION_SECTION_LEGACY_ID,
  openReservationModal,
} from "@/lib/public/reservation-request";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";

export type PublicReservationModalProps = {
  telHref: string | null;
  hours: HoursRow[];
  slotIntervalMinutes: number;
  restaurant: OrderingReservationRestaurant;
};

function clearReservationHash() {
  const hash = window.location.hash.slice(1);
  if (hash === RESERVATION_SECTION_LEGACY_ID || hash === RESERVATION_FORM_ID) {
    const url = `${window.location.pathname}${window.location.search}`;
    window.history.replaceState(null, "", url);
  }
}

export function PublicReservationModalHost({
  children,
  telHref,
  hours,
  slotIntervalMinutes,
  restaurant,
}: PublicReservationModalProps & { children: ReactNode }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener(OPEN_RESERVATION_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_RESERVATION_EVENT, onOpen);
  }, []);

  useEffect(() => {
    const onHash = () => {
      const hash = window.location.hash.slice(1);
      if (hash === RESERVATION_SECTION_LEGACY_ID || hash === RESERVATION_FORM_ID) {
        openReservationModal();
        clearReservationHash();
      }
    };
    onHash();
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  return (
    <>
      {children}
      <HomeReservationModal
        open={open}
        onClose={() => setOpen(false)}
        telHref={telHref}
        hours={hours}
        slotIntervalMinutes={slotIntervalMinutes}
        restaurant={restaurant}
      />
    </>
  );
}