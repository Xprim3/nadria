import type { PublicPromoPoster } from "@/lib/promo";

const PROMO_STORAGE_BASE =
  "https://br-rapid-term-bhm2yknp.storage.c-10.eu-central-1.aws.neon.tech/adria-images";

/** Same three posters as production (Tagesangebot, Pizza BBQ, Weihnachten). */
export const LIVE_PROMO_TEST_POSTERS: PublicPromoPoster[] = [
  {
    id: "live-menu",
    storagePath: "promo/ffc8f41d-1f37-415d-b627-98fed5c43342.jpeg",
    imageUrl: `${PROMO_STORAGE_BASE}/promo/ffc8f41d-1f37-415d-b627-98fed5c43342.jpeg`,
    linkUrl: null,
  },
  {
    id: "live-pizza",
    storagePath: "promo/68d0aad3-d03a-4b03-ad17-3f7bd718aa63.jpeg",
    imageUrl: `${PROMO_STORAGE_BASE}/promo/68d0aad3-d03a-4b03-ad17-3f7bd718aa63.jpeg`,
    linkUrl: null,
  },
  {
    id: "live-christmas",
    storagePath: "promo/ff71d8d4-59e5-47f3-a993-97edb0eec997.jpeg",
    imageUrl: `${PROMO_STORAGE_BASE}/promo/ff71d8d4-59e5-47f3-a993-97edb0eec997.jpeg`,
    linkUrl: null,
  },
];