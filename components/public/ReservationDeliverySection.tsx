import Image from "@/components/AppImage";
import { LuxuryPillLink } from "@/components/public/luxury/LuxuryPillLink";
import { LuxurySectionEyebrow } from "@/components/public/luxury/LuxurySectionEyebrow";
import { luxuryWrapClass } from "@/components/public/luxury/styles";
import { LuxuryReservePillButton } from "@/components/public/luxury/LuxuryReservePillButton";
import type { OrderingReservationRestaurant } from "@/lib/data/ordering-storefront";
import type { HoursRow } from "@/lib/ordering/hours";
import type { ReactNode } from "react";

const lieferandoUrl =
  "https://www.lieferando.de/en/menu/ristorante-pizzeria-adria-trier";
const fallbackTelHref = "tel:+496519664588";
const RESERVATION_SECTION_PHOTO_SRC = "/images/reservation-luxury-marble.jpeg";
const RESTAURANT_PIZZA_SRC = "/images/menu/pizza.jpeg";
const DELIVERY_PIZZA_SRC = "/images/menu/pizza.jpeg";

function displayPhoneFromTel(tel: string) {
  const raw = tel
    .replace(/^tel:\s*/i, "")
    .replace(/[^\d+]/g, "");
  const local = raw.startsWith("+49") ? `0${raw.slice(3)}` : raw;

  if (local === "06519664588") {
    return "0651 966 45 88";
  }

  return local.replace(/(.{4})(?=.)/g, "$1 ").trim();
}

function SplitBlock({
  reverse = false,
  visual,
  children,
}: {
  reverse?: boolean;
  visual: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-14 xl:gap-20">
      <div className={reverse ? "min-w-0 lg:order-2" : "min-w-0"}>{children}</div>
      <div className={reverse ? "min-w-0 lg:order-1" : "min-w-0"}>{visual}</div>
    </div>
  );
}

function SectionVisual({
  src,
  alt,
  label,
}: {
  src: string;
  alt: string;
  label: string;
}) {
  return (
    <figure className="relative m-0 aspect-[4/3.4] min-h-72 overflow-hidden rounded-[20px] border border-luxury-gold/20 sm:min-h-[26rem]">
      <Image src={src} alt={alt} fill className="object-cover" sizes="(min-width: 1024px) 46vw, 100vw" />
      <figcaption className="absolute bottom-5 left-5">
        <span className="inline-flex items-center gap-2 rounded-full border border-luxury-gold/30 bg-luxury-dark/70 px-3.5 py-2 font-luxury-sans text-[0.68rem] tracking-[0.24em] text-luxury-gold uppercase backdrop-blur-md before:h-1.5 before:w-1.5 before:rounded-full before:bg-luxury-gold-fill before:content-['']">
          {label}
        </span>
      </figcaption>
    </figure>
  );
}

function DotList({ items }: { items: readonly string[] }) {
  return (
    <ul className="mt-8 grid gap-2.5">
      {items.map((item) => (
        <li key={item} className="relative pl-5 font-luxury-sans text-sm leading-relaxed text-luxury-cream/75 sm:text-base">
          <span className="absolute top-[0.65em] left-0 h-1.5 w-1.5 rounded-full bg-luxury-gold-fill" aria-hidden />
          {item}
        </li>
      ))}
    </ul>
  );
}

const menuHighlights = [
  "Holzofenpizza",
  "Hausgemachte Pasta",
  "Antipasti",
  "Desserts",
] as const;

const orderingHighlights = [
  "Direkt online bestellen für Abholung im Restaurant oder Lieferung",
  "Aktuelle Verfügbarkeit und Zeiten direkt im Bestellmenü",
  "Live-Bestellstatus nach der Aufgabe",
] as const;

/** Existing reservation copy (VisitPaths + AGB wording). */
const reservationHighlights = [
  "Reservieren Sie Ihren Tisch direkt über das Formular auf dieser Seite.",
  "Eine über die Website gesendete Tischreservierung ist eine Anfrage.",
  "Die Reservierung ist erst verbindlich, wenn wir sie bestätigen.",
] as const;

export function RestaurantMenuSection({
  restaurantMenuHref,
}: {
  restaurantMenuHref: string;
}) {
  const restaurantMenuExternal = /^https?:\/\//i.test(restaurantMenuHref);

  return (
    <section
      id="menu"
      className="scroll-mt-header border-b border-luxury-bronze/25 bg-public-dark-surface py-18 text-luxury-cream sm:py-24"
    >
      <div className={luxuryWrapClass}>
        <SplitBlock
          visual={
            <SectionVisual src={RESTAURANT_PIZZA_SRC} alt="Pizza Speziale" label="Restaurant" />
          }
        >
          <LuxurySectionEyebrow>Restaurant</LuxurySectionEyebrow>
          <h2 className="mt-4 font-luxury-serif text-[clamp(2rem,3.8vw,3.3rem)] leading-tight font-normal tracking-tight">
            Restaurant-
            <span className="font-luxury-display text-luxury-gold italic">Menü</span>
          </h2>
          <p className="mt-5 max-w-xl font-luxury-sans text-base leading-relaxed text-luxury-cream/75 sm:text-[1.05rem]">
            Italienische Klassiker, Hauspizzen, Pasta, Antipasti und Desserts direkt am Tisch serviert. Öffne die Speisekarte als PDF und sieh dir die aktuelle Karte in Ruhe an.
          </p>
          <LuxuryPillLink
            href={restaurantMenuHref}
            className="mt-7"
            external={restaurantMenuExternal}
          >
            Speisekarte öffnen
          </LuxuryPillLink>
          <DotList items={menuHighlights} />
        </SplitBlock>
      </div>
    </section>
  );
}

export function DeliveryOrderingSection({
  telHref,
  orderingEnabled = true,
}: {
  telHref: string | null;
  orderingEnabled?: boolean;
}) {
  const phoneLink = telHref ?? fallbackTelHref;
  const phoneText = displayPhoneFromTel(phoneLink);
  const orderHref = orderingEnabled ? "/bestellen" : "https://skanom.com/adriatrier";

  return (
    <section
      id="lieferung"
      className="scroll-mt-header border-b border-luxury-bronze/25 py-18 text-luxury-cream sm:py-24 [background-image:linear-gradient(180deg,color-mix(in_srgb,#3a1410_86%,transparent),color-mix(in_srgb,#2c100d_86%,transparent))]"
    >
      <div className={luxuryWrapClass}>
        <SplitBlock
          reverse
          visual={
            <div className="relative aspect-[4/3.4] min-h-72 overflow-hidden rounded-[20px] border border-luxury-gold/20 bg-[radial-gradient(circle_at_50%_45%,#5a2219,#2c100d_75%)] sm:min-h-[26rem]">
              <Image
                src={DELIVERY_PIZZA_SRC}
                alt="Pizza zum Mitnehmen"
                fill
                className="object-cover"
                sizes="(min-width: 1024px) 46vw, 100vw"
              />
              <span className="absolute bottom-5 left-5 inline-flex items-center gap-2 rounded-full border border-luxury-gold/30 bg-luxury-dark/70 px-3.5 py-2 font-luxury-sans text-[0.68rem] tracking-[0.24em] text-luxury-gold uppercase backdrop-blur-md before:h-1.5 before:w-1.5 before:rounded-full before:bg-luxury-gold-fill before:content-['']">
                Abholung & Lieferung
              </span>
            </div>
          }
        >
          <LuxurySectionEyebrow>Online bestellen</LuxurySectionEyebrow>
          <h2 className="mt-4 font-luxury-serif text-[clamp(2rem,3.8vw,3.3rem)] leading-tight font-normal tracking-tight">
            Lieferung &{" "}
            <span className="font-luxury-display text-luxury-gold italic">Abholung</span>
          </h2>
          <p className="mt-5 max-w-xl font-luxury-sans text-base leading-relaxed text-luxury-cream/75 sm:text-[1.05rem]">
            Bestelle frische Pizza, Pasta und mehr direkt online: zur Abholung im Restaurant oder bequem zur Lieferung, ohne Umwege.
          </p>
          <LuxuryPillLink href={orderHref} className="mt-7" external={!orderingEnabled}>
            Jetzt online bestellen
          </LuxuryPillLink>
          <DotList items={orderingHighlights} />
          <div className="mt-8 border-t border-luxury-gold/20 pt-6">
            <LuxurySectionEyebrow className="text-[0.68rem]">
              Telefonisch bestellen
            </LuxurySectionEyebrow>
            <a
              href={phoneLink}
              className="mt-3 block font-luxury-serif text-[clamp(1.8rem,2.6vw,2.4rem)] text-luxury-cream transition hover:text-luxury-gold"
            >
              {phoneText}
            </a>
            <p className="mt-2 font-luxury-sans text-sm text-luxury-cream/75">
              Lieber persönlich? Ruf uns für Abholung oder Lieferung an.
            </p>
            <p className="mt-3 font-luxury-sans text-sm text-luxury-cream/75">
              Alternativ auch über{" "}
              <a
                href={lieferandoUrl}
                target="_blank"
                rel="external noopener noreferrer"
                className="text-luxury-gold underline underline-offset-[3px]"
              >
                Lieferando
              </a>
            </p>
          </div>
        </SplitBlock>
      </div>
    </section>
  );
}

export function HomeReservationPromoSection({
  telHref,
}: {
  telHref: string | null;
}) {
  const phoneLink = telHref ?? fallbackTelHref;
  const phoneText = displayPhoneFromTel(phoneLink);

  return (
    <section
      id="reservations"
      className="scroll-mt-header border-b border-luxury-bronze/25 py-18 text-luxury-cream sm:py-24 [background-image:linear-gradient(180deg,color-mix(in_srgb,#3a1410_86%,transparent),color-mix(in_srgb,#2c100d_86%,transparent))]"
      aria-labelledby="reservations-title"
    >
      <div className={luxuryWrapClass}>
        <SplitBlock
          reverse
          visual={
            <SectionVisual
              src={RESERVATION_SECTION_PHOTO_SRC}
              alt="Gedeckter Tisch im Restaurant"
              label="Im Restaurant"
            />
          }
        >
          <LuxurySectionEyebrow>Reservierung</LuxurySectionEyebrow>
          <h2
            id="reservations-title"
            className="mt-4 font-luxury-serif text-[clamp(2rem,3.8vw,3.3rem)] leading-tight font-normal tracking-tight"
          >
            Tisch{" "}
            <span className="font-luxury-display text-luxury-gold italic">reservieren</span>
          </h2>
          <p className="mt-5 max-w-xl font-luxury-sans text-base leading-relaxed text-luxury-cream/75 sm:text-[1.05rem]">
            Reservieren Sie Ihren Tisch direkt über das Formular auf dieser Seite.
          </p>
          <LuxuryReservePillButton className="mt-7" />
          <DotList items={reservationHighlights} />
          <div className="mt-8 border-t border-luxury-gold/20 pt-6">
            <LuxurySectionEyebrow className="text-[0.68rem]">
              Im Restaurant
            </LuxurySectionEyebrow>
            <a
              href={phoneLink}
              className="mt-3 block font-luxury-serif text-[clamp(1.8rem,2.6vw,2.4rem)] text-luxury-cream transition hover:text-luxury-gold"
            >
              {phoneText}
            </a>
            <p className="mt-2 font-luxury-sans text-sm text-luxury-cream/75">
              Für Tischreservierungen erreichen Sie uns telefonisch.
            </p>
          </div>
        </SplitBlock>
      </div>
    </section>
  );
}

/** @deprecated Use {@link HomeReservationPromoSection} plus {@link PublicReservationModalHost}. */
export function HomeReservationSection(props: {
  telHref: string | null;
  hours: HoursRow[];
  slotIntervalMinutes: number;
  restaurant: OrderingReservationRestaurant;
}) {
  return <HomeReservationPromoSection telHref={props.telHref} />;
}

/** @deprecated Use individual section exports in page order. Kept for compatibility. */
export function ReservationDeliverySection({
  telHref,
  hours,
  slotIntervalMinutes,
  restaurant,
  restaurantMenuHref,
  orderingEnabled = true,
}: {
  telHref: string | null;
  hours: HoursRow[];
  slotIntervalMinutes: number;
  restaurant: OrderingReservationRestaurant;
  restaurantMenuHref: string;
  orderingEnabled?: boolean;
}) {
  return (
    <>
      <RestaurantMenuSection restaurantMenuHref={restaurantMenuHref} />
      <DeliveryOrderingSection telHref={telHref} orderingEnabled={orderingEnabled} />
      <HomeReservationSection
        telHref={telHref}
        hours={hours}
        slotIntervalMinutes={slotIntervalMinutes}
        restaurant={restaurant}
      />
    </>
  );
}