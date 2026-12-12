"use client";

import { PromoModal } from "@/components/public/PromoModal";
import type { PublicPromoPoster } from "@/lib/promo";
import { useEffect } from "react";

const MOCK_POSTERS: PublicPromoPoster[] = [
  {
    id: "mock-menu",
    storagePath: "mock/menu",
    imageUrl: "/promo-mock/menu.svg",
    linkUrl: null,
  },
  {
    id: "mock-pizza",
    storagePath: "mock/pizza",
    imageUrl: "/promo-mock/pizza.svg",
    linkUrl: null,
  },
  {
    id: "mock-christmas",
    storagePath: "mock/christmas",
    imageUrl: "/promo-mock/christmas.svg",
    linkUrl: null,
  },
];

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
      <PromoModal posters={MOCK_POSTERS.slice(0, count)} />
    </div>
  );
}