import type { PublicSitePayload } from "@/lib/data/public-site";
import type { OrderingReservationRestaurant } from "@/lib/data/ordering-storefront";
import { ADRIA_VERIFIED_GOOGLE_REVIEWS } from "@/lib/public/adria-google-reviews";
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

/** Mirrors production gallery captions/order for Teller + Galerie QA. */
const gallerySeeds = [
  {
    caption: "Bistecca Speziale",
    imageUrl:
      "https://br-rapid-term-bhm2yknp.storage.c-10.eu-central-1.aws.neon.tech/adria-images/static/061fa915-58dc-41e2-b7d6-cd13338b1019.jpg",
    order: 1,
  },
  {
    caption: "Pappardelle Catania",
    imageUrl:
      "https://br-rapid-term-bhm2yknp.storage.c-10.eu-central-1.aws.neon.tech/adria-images/static/4bba6a6a-0368-4721-9a78-98c9995e031b.jpg",
    order: 2,
  },
  {
    caption: "Gambas al Aglio",
    imageUrl:
      "https://br-rapid-term-bhm2yknp.storage.c-10.eu-central-1.aws.neon.tech/adria-images/static/c6e091b3-b36e-4916-acfa-4c84a5d971a1.jpg",
    order: 3,
  },
  {
    caption: "Pizza Speziale",
    imageUrl:
      "https://br-rapid-term-bhm2yknp.storage.c-10.eu-central-1.aws.neon.tech/adria-images/static/736ae528-ff98-4064-864c-69b6096aea44.jpg",
    order: 4,
  },
  {
    caption: "Carpaccio",
    imageUrl:
      "https://br-rapid-term-bhm2yknp.storage.c-10.eu-central-1.aws.neon.tech/adria-images/slider/6cb85ba4-b575-45f4-8af4-231b4825ac3f.jpg",
    order: 5,
  },
  {
    caption: "Gnocchi Sorrentina",
    imageUrl:
      "https://br-rapid-term-bhm2yknp.storage.c-10.eu-central-1.aws.neon.tech/adria-images/slider/7ef1a8bb-9631-4307-8637-882505c68981.jpg",
    order: 6,
  },
  {
    caption: "Calamari fritti",
    imageUrl:
      "https://br-rapid-term-bhm2yknp.storage.c-10.eu-central-1.aws.neon.tech/adria-images/slider/e3e38ba4-6a3f-4560-a1a1-9dbaa068978c.jpg",
    order: 7,
  },
  {
    caption: "Risotto Marinara",
    imageUrl:
      "https://br-rapid-term-bhm2yknp.storage.c-10.eu-central-1.aws.neon.tech/adria-images/slider/6d879d4c-9fa6-4f10-998e-48767aea6d2f.jpg",
    order: 8,
  },
  {
    caption: "Tagliata de Manzo e Rucola",
    imageUrl:
      "https://br-rapid-term-bhm2yknp.storage.c-10.eu-central-1.aws.neon.tech/adria-images/slider/54ed5c97-01a7-4efb-a375-9a3677157b7d.jpg",
    order: 9,
  },
  {
    caption: "Pasta Marinara",
    imageUrl:
      "https://br-rapid-term-bhm2yknp.storage.c-10.eu-central-1.aws.neon.tech/adria-images/slider/1c5dd734-fcf6-4a21-a0bc-5eea4ddf3e5b.jpg",
    order: 10,
  },
  {
    caption: "Calamari gegrillt",
    imageUrl:
      "https://br-rapid-term-bhm2yknp.storage.c-10.eu-central-1.aws.neon.tech/adria-images/slider/473867fc-4080-46ea-9cf4-f3b2ca5b090c.jpg",
    order: 11,
  },
  {
    caption: "Tiramisu",
    imageUrl:
      "https://br-rapid-term-bhm2yknp.storage.c-10.eu-central-1.aws.neon.tech/adria-images/slider/0e2f4f50-2068-45e6-940a-ab66cce54007.jpg",
    order: 12,
  },
] as const;

export const homepageLabGallery: PublicSitePayload["gallery"] = gallerySeeds.map(
  (item, index) => ({
    id: `lab-gal-${index}`,
    caption: item.caption,
    sort_order: item.order,
    storage_path: `static/lab-${index}.jpg`,
    imageUrl: item.imageUrl,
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

/** Real Google reviews for visual QA. Production `public.review` is currently empty. */
export const homepageLabReviews: PublicSitePayload["reviews"] =
  ADRIA_VERIFIED_GOOGLE_REVIEWS;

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