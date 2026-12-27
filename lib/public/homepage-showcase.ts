import type { PublicSitePayload } from "@/lib/data/public-site";

export type ShowcaseDish = {
  imageUrl: string;
  title: string;
  category: string;
  alt: string;
  /** Menu description when the gallery caption matches a menu item name. */
  description: string | null;
};

type MenuDescriptionSource = {
  name: string;
  description: string | null;
};

function normalizeDishName(value: string) {
  return value.trim().toLowerCase();
}

function menuDescriptionForTitle(
  title: string,
  menuItems: MenuDescriptionSource[],
): string | null {
  const key = normalizeDishName(title);
  for (const item of menuItems) {
    if (normalizeDishName(item.name) !== key) continue;
    const description = item.description?.trim();
    if (description) return description;
  }
  return null;
}

export type MenuCategoryCard = {
  num: string;
  name: string;
  imageSrc: string;
  imageAlt: string;
};

const FALLBACK_DISHES: ShowcaseDish[] = [
  {
    imageUrl: "/images/menu/fish.jpeg",
    title: "Gambas al Aglio",
    category: "Fisch",
    alt: "Gambas al Aglio",
    description: null,
  },
  {
    imageUrl: "/images/menu/pasta.png",
    title: "Pappardelle Catania",
    category: "Pasta",
    alt: "Pappardelle Catania",
    description: null,
  },
  {
    imageUrl: "/images/menu/pizza.jpeg",
    title: "Pizza Speziale",
    category: "Pizza",
    alt: "Pizza Speziale",
    description: null,
  },
];

/** Gallery rows with URLs, excluding hero assets, ordered like the public gallery. */
export function galleryDishesForHomepage(
  items: PublicSitePayload["gallery"],
  menuItems: MenuDescriptionSource[] = [],
): ShowcaseDish[] {
  const withUrl = items
    .filter(
      (item): item is typeof item & { imageUrl: string } =>
        Boolean(item.imageUrl) && !item.storage_path.startsWith("hero/"),
    )
    .sort((a, b) => a.sort_order - b.sort_order);

  const seen = new Set<string>();
  const dishes: ShowcaseDish[] = [];

  for (const item of withUrl) {
    const title = item.caption?.trim();
    if (!title) continue;
    const key = title.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const category = inferCategoryFromCaption(title);
    dishes.push({
      imageUrl: item.imageUrl,
      title,
      category,
      alt: title,
      description: menuDescriptionForTitle(title, menuItems),
    });
  }

  return dishes.length > 0 ? dishes : FALLBACK_DISHES;
}

function inferCategoryFromCaption(caption: string): string {
  const lower = caption.toLowerCase();
  if (lower.includes("pizza")) return "Pizza";
  if (lower.includes("pasta") || lower.includes("gnocchi") || lower.includes("risotto")) {
    return "Pasta";
  }
  if (lower.includes("tiramisu") || lower.includes("dessert")) return "Dessert";
  if (
    lower.includes("gambas") ||
    lower.includes("calamari") ||
    lower.includes("pesce") ||
    lower.includes("fisch")
  ) {
    return "Fisch";
  }
  if (lower.includes("bistecca") || lower.includes("tagliata") || lower.includes("carne")) {
    return "Fleisch";
  }
  if (lower.includes("carpaccio") || lower.includes("antipasto")) return "Antipasti";
  return "Aus unserer Küche";
}

const CATEGORY_DISH_FALLBACKS: Record<string, string> = {
  Antipasti: "/images/menu/carpaccio.jpg",
  Fleisch: "/images/menu/tagliata-manzo.jpg",
};

function firstGalleryImageForCategory(
  gallery: PublicSitePayload["gallery"] | undefined,
  categoryLabel: string,
): string | undefined {
  if (!gallery?.length) return undefined;
  const sorted = [...gallery]
    .filter((item): item is typeof item & { imageUrl: string; caption: string } =>
      Boolean(item.imageUrl && item.caption?.trim()),
    )
    .sort((a, b) => a.sort_order - b.sort_order);

  for (const item of sorted) {
    if (inferCategoryFromCaption(item.caption) === categoryLabel) {
      return item.imageUrl;
    }
  }
  return undefined;
}

function categoryCardImage(
  gallery: PublicSitePayload["gallery"] | undefined,
  categoryLabel: string,
  defaultSrc: string,
): string {
  return (
    firstGalleryImageForCategory(gallery, categoryLabel) ??
    CATEGORY_DISH_FALLBACKS[categoryLabel] ??
    defaultSrc
  );
}

export function menuCategoryCards(
  menuPdfHref: string,
  gallery?: PublicSitePayload["gallery"],
): (MenuCategoryCard & { href: string })[] {
  return [
    {
      num: "01",
      name: "Pizza",
      imageSrc: "/images/menu/pizza.jpeg",
      imageAlt: "Pizza aus dem Holzofen",
      href: menuPdfHref,
    },
    {
      num: "02",
      name: "Pasta",
      imageSrc: "/images/menu/pasta.png",
      imageAlt: "Hausgemachte Pasta",
      href: menuPdfHref,
    },
    {
      num: "03",
      name: "Antipasti",
      imageSrc: categoryCardImage(gallery, "Antipasti", CATEGORY_DISH_FALLBACKS.Antipasti!),
      imageAlt: "Antipasti",
      href: menuPdfHref,
    },
    {
      num: "04",
      name: "Salate",
      imageSrc: "/images/menu/salad.jpeg",
      imageAlt: "Salate",
      href: menuPdfHref,
    },
    {
      num: "05",
      name: "Fleisch",
      imageSrc: categoryCardImage(gallery, "Fleisch", CATEGORY_DISH_FALLBACKS.Fleisch!),
      imageAlt: "Fleischgerichte",
      href: menuPdfHref,
    },
    {
      num: "06",
      name: "Fisch",
      imageSrc: "/images/menu/fish.jpeg",
      imageAlt: "Fischgerichte",
      href: menuPdfHref,
    },
  ];
}

export const SIGNATURE_GRID_SPANS = ["col-span-12 lg:col-span-7", "col-span-12 lg:col-span-5", "col-span-12 sm:col-span-6 lg:col-span-4"] as const;