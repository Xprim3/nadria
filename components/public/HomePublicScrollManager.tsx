"use client";

import {
  RESERVATION_FORM_ID,
  RESERVATION_SECTION_LEGACY_ID,
} from "@/lib/public/reservation-request";
import { useLayoutEffect } from "react";

function isReservationHash(hash: string) {
  return hash === RESERVATION_SECTION_LEGACY_ID || hash === RESERVATION_FORM_ID;
}

function applyHomeScrollPosition() {
  const hash = window.location.hash.slice(1);
  if (isReservationHash(hash)) return;

  if (hash) {
    const target = document.getElementById(hash);
    if (target) {
      target.scrollIntoView({ behavior: "instant", block: "start" });
      return;
    }
  }

  window.scrollTo({ top: 0, left: 0, behavior: "instant" });
}

function scheduleHomeScrollPosition() {
  applyHomeScrollPosition();
  requestAnimationFrame(() => {
    applyHomeScrollPosition();
    requestAnimationFrame(applyHomeScrollPosition);
  });
}

/**
 * Full homepage reloads should open on the hero, not restore a prior gallery scroll.
 * Intentional fragment links (#about, #teller, …) still scroll to their section.
 */
export function HomePublicScrollManager() {
  useLayoutEffect(() => {
    const previous = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";

    scheduleHomeScrollPosition();

    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) scheduleHomeScrollPosition();
    };
    window.addEventListener("pageshow", onPageShow);

    return () => {
      window.removeEventListener("pageshow", onPageShow);
      window.history.scrollRestoration = previous;
    };
  }, []);

  return null;
}