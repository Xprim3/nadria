"use client";

import { ActiveOrderPill } from "@/components/ordering/ActiveOrderBanner";

/** Mounted once in the root layout for all public guest pages. */
export function ActiveOrderPillHost() {
  return <ActiveOrderPill />;
}