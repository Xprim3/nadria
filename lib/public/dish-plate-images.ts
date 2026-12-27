import type { ShowcaseDish } from "@/lib/public/homepage-showcase";

const PLATE_BY_TITLE_KEY: Record<string, string> = {
  "bistecca speziale": "/images/plates/bistecca-speziale-plate.png",
  "pappardelle catania": "/images/plates/pasta-plate.png",
  "gambas al aglio": "/images/plates/fish-plate.png",
  "pizza speziale": "/images/plates/pizza-plate.png",
  tiramisu: "/images/plates/tiramisu-plate.png",
  carpaccio: "/images/plates/carpaccio-plate.png",
  "tagliata de manzo e rucola": "/images/plates/tagliata-manzo-plate.png",
};

const PLATE_BY_SOURCE_BASENAME: Record<string, string> = {
  "bistecca-speziale.jpg": "/images/plates/bistecca-speziale-plate.png",
  "pasta.png": "/images/plates/pasta-plate.png",
  "fish.jpeg": "/images/plates/fish-plate.png",
  "pizza.jpeg": "/images/plates/pizza-plate.png",
  "tiramisu.jpg": "/images/plates/tiramisu-plate.png",
  "carpaccio.jpg": "/images/plates/carpaccio-plate.png",
  "tagliata-manzo.jpg": "/images/plates/tagliata-manzo-plate.png",
};

function normalizeTitleKey(title: string): string {
  return title.trim().toLowerCase();
}

function basenameFromImageUrl(imageUrl: string): string {
  const path = imageUrl.split("?")[0] ?? imageUrl;
  const segments = path.split("/");
  return segments[segments.length - 1] ?? "";
}

/** Isolated plate PNG for homepage Teller carousel, when we have one. */
export function dishPlateImageUrl(dish: ShowcaseDish): string | null {
  const byTitle = PLATE_BY_TITLE_KEY[normalizeTitleKey(dish.title)];
  if (byTitle) return byTitle;

  const base = basenameFromImageUrl(dish.imageUrl);
  return PLATE_BY_SOURCE_BASENAME[base] ?? null;
}

export function dishPlateCarouselSrc(dish: ShowcaseDish): string {
  return dishPlateImageUrl(dish) ?? dish.imageUrl;
}

export function dishUsesPlateAsset(dish: ShowcaseDish): boolean {
  return dishPlateImageUrl(dish) !== null;
}