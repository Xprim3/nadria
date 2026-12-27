import type { PublicSitePayload } from "@/lib/data/public-site";
import type { OrderingReservationRestaurant } from "@/lib/data/ordering-storefront";
import {
  DEFAULT_GOOGLE_LISTING_URL,
  DEFAULT_GOOGLE_WRITE_REVIEW_URL,
} from "@/lib/public/google-reviews";

/** Dev-only fixtures for /homepage-lab visual QA without a database. */
export const homepageLabRestaurant = {
  name: "Pizzeria Adria",
  tagline: "Pizzeria & Restaurant",
  story:
    "Von Anfang an war die Vision einfach: authentische italienische Aromen, traditionelle Rezepte und eine einladende Atmosphäre nach Trier-Quint bringen.\n\nHeute ist die Pizzeria Adria weiterhin ein familiengeführtes Restaurant, in dem jedes Gericht Sorgfalt, Handwerk und das Gefühl von Zuhause trägt.",
  phone: "0651 966 45 88",
  email: "pizzeria@adriatrier.de",
  address_line: "Koblenzer Str. 1F",
  postal_code: "54293",
  city: "Trier",
  country: "Deutschland",
  show_notices: false,
  aboutImageUrl: "/images/about2.jpeg",
  aboutDetailImageUrl: "/images/about3.jpeg",
} as PublicSitePayload["restaurant"];

const gallerySeeds = [
  { caption: "Bistecca Speziale", path: "/images/menu/bistecca-speziale.jpg", order: 1 },
  { caption: "Pappardelle Catania", path: "/images/menu/pasta.png", order: 2 },
  { caption: "Gambas al Aglio", path: "/images/menu/fish.jpeg", order: 3 },
  { caption: "Pizza Speziale", path: "/images/menu/pizza.jpeg", order: 4 },
  { caption: "Tiramisu", path: "/images/menu/tiramisu.jpg", order: 5 },
  { caption: "Carpaccio", path: "/images/menu/carpaccio.jpg", order: 6 },
  { caption: "Tagliata de Manzo e Rucola", path: "/images/menu/tagliata-manzo.jpg", order: 7 },
] as const;

export const homepageLabGallery: PublicSitePayload["gallery"] = gallerySeeds.map(
  (item, index) => ({
    id: `lab-gal-${index}`,
    caption: item.caption,
    sort_order: item.order,
    storage_path: `static/lab-${index}.jpg`,
    imageUrl: item.path,
  }),
);

export const homepageLabGoogleSummary = {
  rating: 4.8,
  ratingLabelDe: "4,8",
  reviewCount: 376,
  reviewCountLabelDe: "376 Google-Bewertungen",
  listingUrl: DEFAULT_GOOGLE_LISTING_URL,
  writeReviewUrl: DEFAULT_GOOGLE_WRITE_REVIEW_URL,
} as PublicSitePayload["googleReviewSummary"];

export const homepageLabHoursByDay = [
  { day: 0, label: "Montag", line: "Geschlossen" },
  { day: 1, label: "Dienstag", line: "11:00 – 14:00 und 17:00 – 22:00" },
  { day: 2, label: "Mittwoch", line: "11:00 – 14:00 und 17:00 – 22:00" },
  { day: 3, label: "Donnerstag", line: "11:00 – 14:00 und 17:00 – 22:00" },
  { day: 4, label: "Freitag", line: "11:00 – 14:00 und 17:00 – 22:00" },
  { day: 5, label: "Samstag", line: "11:00 – 14:00 und 17:00 – 22:00" },
  { day: 6, label: "Sonntag", line: "11:00 – 14:00 und 17:00 – 22:00" },
] as PublicSitePayload["hoursByDay"];

export const homepageLabReservationRestaurant = {
  id: "lab-restaurant",
  name: homepageLabRestaurant.name,
  phone: homepageLabRestaurant.phone ?? null,
  address_line: homepageLabRestaurant.address_line ?? null,
  postal_code: homepageLabRestaurant.postal_code ?? null,
  city: homepageLabRestaurant.city ?? null,
  coverImageUrl: "/images/hero-kitchen-poster.jpg",
} satisfies OrderingReservationRestaurant;