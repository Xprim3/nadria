"use client";

import { PromoModal } from "@/components/public/PromoModal";
import { LIVE_PROMO_TEST_POSTERS } from "@/lib/promo-test-fixtures";
import { useEffect } from "react";

const STORAGE_KEY = "adriade-promo-modal-dismiss";

export function PromoModalTestClient({ count }: { count: number }) {
  useEffect(() => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <PromoModal posters={LIVE_PROMO_TEST_POSTERS.slice(0, count)} />
    </div>
  );
}