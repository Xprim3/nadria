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
const RESERVATION_DINING_PHOTO_SRC = "/images/about7.jpeg";
/** Decorative photorealistic food-prep backdrop (not a real Adria kitchen photo). */
const DELIVERY_BAND_PHOTO_SRC = "/images/delivery-food-prep.jpg";

const menuDishStack = [
  {
    src: "/images/menu/pasta.png",
    alt: "Hausgemachte Pasta",
    className:
      "absolute inset-[8%_28%_22%_8%] z-[1] overflow-hidden rounded-[14px] border border-luxury-gold/25 shadow-[0_18px_40px_rgba(8,5,3,0.45)]",
  },
  {
    src: "/images/menu/carpaccio.jpg",
    alt: "Carpaccio",
    className:
      "absolute right-[6%] bottom-[8%] z-[2] h-[46%] w-[48%] overflow-hidden rounded-[12px] border border-luxury-gold/30 shadow-[0_14px_32px_rgba(8,5,3,0.5)]",
  },
  {
    src: "/images/menu/tiramisu.jpg",
    alt: "Tiramisu",
    className:
      "absolute top-[7%] right-[9%] z-[3] h-[34%] w-[36%] overflow-hidden rounded-[12px] border border-luxury-gold/35 shadow-[0_12px_28px_rgba(8,5,3,0.48)]",
  },
] as const;

const menuIndexItems = [
  "Holzofenpizza",
  "Hausgemachte Pasta",
  "Antipasti",
  "Desserts",
] as const;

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

function MenuDishStackVisual() {
  return (
    <figure className="relative m-0">
      <div className="relative aspect-[4/3.4] min-h-72 overflow-hidden rounded-[20px] border border-luxury-gold/35 bg-[linear-gradient(160deg,rgba(42,28,20,0.92),rgba(18,11,8,0.96))] p-[0.65rem] sm:min-h-[26rem] sm:p-3">
        <div className="relative h-full w-full overflow-hidden rounded-[14px] border border-luxury-gold/15">
          {menuDishStack.map((dish) => (
            <div key={dish.src} className={dish.className}>
              <Image
                src={dish.src}
                alt={dish.alt}
                fill
                className="object-cover"
                sizes="(min-width: 1024px) 28vw, 70vw"
              />
            </div>
          ))}
          <div
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_55%_at_35%_45%,transparent_40%,rgba(12,8,5,0.28)_100%)]"
            aria-hidden
          />
        </div>
      </div>
      <figcaption className="absolute bottom-5 left-5 z-10 sm:bottom-6 sm:left-6">
        <span className="inline-flex items-center gap-2 rounded-full border border-luxury-gold/30 bg-luxury-dark/70 px-3.5 py-2 font-luxury-sans text-[0.68rem] tracking-[0.24em] text-luxury-gold uppercase backdrop-blur-md before:h-1.5 before:w-1.5 before:rounded-full before:bg-luxury-gold-fill before:content-['']">
          Restaurant
        </span>
      </figcaption>
    </figure>
  );
}

function PrintedMenuIndex({ items }: { items: readonly string[] }) {
  return (
    <ul className="mt-8 max-w-md border-t border-luxury-gold/25">
      {items.map((item) => (
        <li
          key={item}
          className="border-b border-luxury-gold/25 py-3 font-luxury-serif text-[1.02rem] leading-snug tracking-[0.01em] text-luxury-cream/88 sm:py-3.5 sm:text-[1.08rem]"
        >
          {item}
        </li>
      ))}
    </ul>
  );
}

function DiningRoomVisual() {
  return (
    <figure className="relative m-0 aspect-[4/3.4] min-h-72 overflow-hidden rounded-[20px] border border-luxury-gold/25 sm:min-h-[26rem]">
      <Image
        src={RESERVATION_DINING_PHOTO_SRC}
        alt="Gedeckte Tische im Restaurant Adria"
        fill
        className="object-cover object-[50%_42%]"
        sizes="(min-width: 1024px) 46vw, 100vw"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(12,8,5,0.08)_0%,rgba(12,8,5,0.18)_55%,rgba(12,8,5,0.42)_100%)]"
        aria-hidden
      />
      <figcaption className="absolute bottom-5 left-5">
        <span className="inline-flex items-center gap-2 rounded-full border border-luxury-gold/30 bg-luxury-dark/70 px-3.5 py-2 font-luxury-sans text-[0.68rem] tracking-[0.24em] text-luxury-gold uppercase backdrop-blur-md before:h-1.5 before:w-1.5 before:rounded-full before:bg-luxury-gold-fill before:content-['']">
          Im Restaurant
        </span>
      </figcaption>
    </figure>
  );
}

export function RestaurantMenuSection({
  restaurantMenuHref,
}: {
  restaurantMenuHref: string;
}) {
  const restaurantMenuExternal = /^https?:\/\//i.test(restaurantMenuHref);

  return (
    <section
      id="menu"
      className="scroll-mt-header bg-public-dark-surface py-18 text-luxury-cream sm:py-24"
    >
      <div className={luxuryWrapClass}>
        <SplitBlock visual={<MenuDishStackVisual />}>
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
          <PrintedMenuIndex items={menuIndexItems} />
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
      className="scroll-mt-header relative isolate overflow-hidden text-luxury-cream"
      aria-labelledby="lieferung-title"
    >
      <div className="absolute inset-0" aria-hidden>
        <Image
          src={DELIVERY_BAND_PHOTO_SRC}
          alt=""
          fill
          className="object-cover object-[50%_42%]"
          sizes="100vw"
          priority={false}
        />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(12,8,5,0.42)_0%,rgba(12,8,5,0.52)_48%,rgba(12,8,5,0.62)_100%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_55%_60%_at_50%_48%,rgba(12,8,5,0.38)_0%,rgba(12,8,5,0.12)_72%,transparent_100%)]" />
      </div>

      <div
        className={`relative z-10 flex min-h-[22rem] items-center justify-center py-20 text-center sm:min-h-[26rem] sm:py-24 lg:min-h-[30rem] lg:py-28 ${luxuryWrapClass}`}
      >
        <div className="mx-auto flex w-full max-w-2xl flex-col items-center">
          <LuxurySectionEyebrow centered>Online bestellen</LuxurySectionEyebrow>
          <h2
            id="lieferung-title"
            className="mt-4 font-luxury-serif text-[clamp(2rem,3.8vw,3.3rem)] leading-tight font-normal tracking-tight text-balance drop-shadow-[0_2px_18px_rgba(8,5,3,0.55)]"
          >
            Lieferung &{" "}
            <span className="font-luxury-display text-luxury-gold italic">Abholung</span>
          </h2>
          <p className="mt-5 max-w-xl font-luxury-sans text-base leading-relaxed text-pretty text-luxury-cream/88 sm:text-[1.05rem]">
            Bestelle frische Pizza, Pasta und mehr direkt online: zur Abholung im Restaurant oder bequem zur Lieferung, ohne Umwege.
          </p>
          <LuxuryPillLink href={orderHref} className="mt-7" external={!orderingEnabled}>
            Jetzt online bestellen
          </LuxuryPillLink>
          <p className="mt-8 flex max-w-xl flex-wrap items-baseline justify-center gap-x-2.5 gap-y-1 font-luxury-sans text-sm leading-relaxed text-luxury-cream/78 sm:text-[0.95rem]">
            <a
              href={phoneLink}
              className="text-luxury-cream/90 transition hover:text-luxury-gold"
            >
              {phoneText}
            </a>
            <span className="text-luxury-gold/50" aria-hidden>
              ·
            </span>
            <span>
              Alternativ auch über{" "}
              <a
                href={lieferandoUrl}
                target="_blank"
                rel="external noopener noreferrer"
                className="text-luxury-gold underline underline-offset-[3px] transition hover:text-[#efd3a5]"
              >
                Lieferando
              </a>
            </span>
          </p>
        </div>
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
      className="scroll-mt-header bg-public-dark-surface py-18 text-luxury-cream sm:py-24"
      aria-labelledby="reservations-title"
    >
      <div className={luxuryWrapClass}>
        <SplitBlock visual={<DiningRoomVisual />}>
          <LuxurySectionEyebrow>Reservierung</LuxurySectionEyebrow>
          <h2
            id="reservations-title"
            className="mt-4 font-luxury-serif text-[clamp(2rem,3.8vw,3.3rem)] leading-tight font-normal tracking-tight"
          >
            Tisch{" "}
            <span className="font-luxury-display text-luxury-gold italic">reservieren</span>
          </h2>
          <p className="mt-5 max-w-xl font-luxury-sans text-base leading-relaxed text-luxury-cream/75 sm:text-[1.05rem]">
            Mit „Tisch reservieren“ öffnen Sie das Reservierungsformular.
          </p>
          <LuxuryReservePillButton className="mt-7" />
          <p className="mt-6 max-w-md font-luxury-sans text-[0.8125rem] leading-relaxed text-luxury-cream/55 sm:text-sm">
            Eine über die Website gesendete Tischreservierung ist eine Anfrage. Die Reservierung ist erst verbindlich, wenn wir sie bestätigen.
          </p>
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
