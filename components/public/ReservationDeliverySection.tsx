"use client";

import Image from "@/components/AppImage";
import { OrderingReservationCheckout } from "@/components/ordering/OrderingCheckoutFlow";
import type { OrderingReservationRestaurant } from "@/lib/data/ordering-storefront";
import type { HoursRow } from "@/lib/ordering/hours";
import { useState, type ComponentType, type ReactNode, type SVGProps } from "react";

const lieferandoUrl =
  "https://www.lieferando.de/en/menu/ristorante-pizzeria-adria-trier";
const fallbackTelHref = "tel:+496519664588";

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

function IconMenu(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} {...props}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 3v9M10 3v9M6 7h4M14 3v18M18 3c1.657 0 3 1.567 3 3.5S19.657 10 18 10V3Z" />
    </svg>
  );
}

function IconTable(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} {...props}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 10h16M6 10l-1.5 9M18 10l1.5 9M8 10V6.5A2.5 2.5 0 0 1 10.5 4h3A2.5 2.5 0 0 1 16 6.5V10M9 19h6" />
    </svg>
  );
}

function IconDelivery(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} {...props}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 7h11v9H3V7ZM14 10h3.2l2.8 3.2V16h-6v-6ZM6.5 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM17.5 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z" />
    </svg>
  );
}

function IconPhone(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} {...props}>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M6.62 10.79a15.05 15.05 0 0 0 6.59 6.59l2.2-2.2a1 1 0 0 1 1.11-.21 11.72 11.72 0 0 0 3.68.59 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1 11.72 11.72 0 0 0 .59 3.68 1 1 0 0 1-.21 1.11l-2.26 2z"
      />
    </svg>
  );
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
  Icon,
}: {
  src: string;
  alt: string;
  label: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
}) {
  return (
    <div className="relative min-h-72 overflow-hidden rounded-[2rem] shadow-[0_28px_80px_rgba(0,0,0,0.38)] ring-1 ring-white/15 sm:min-h-[26rem]">
      <Image
        src={src}
        alt={alt}
        fill
        className="object-cover"
        sizes="(min-width: 1024px) 46vw, 100vw"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/55 via-black/5 to-transparent"
        aria-hidden
      />
      <div className="absolute bottom-5 left-5 inline-flex items-center gap-2.5 rounded-full border border-white/20 bg-black/50 px-3.5 py-2 text-white backdrop-blur-md">
        <Icon className="h-4 w-4 text-amber-100" aria-hidden />
        <span className="text-xs font-semibold uppercase tracking-[0.2em]">{label}</span>
      </div>
    </div>
  );
}

export function ReservationDeliverySection({
  telHref,
  hours,
  slotIntervalMinutes,
  restaurant,
  restaurantMenuHref,
}: {
  telHref: string | null;
  hours: HoursRow[];
  slotIntervalMinutes: number;
  restaurant: OrderingReservationRestaurant;
  restaurantMenuHref: string;
}) {
  const phoneLink = telHref ?? fallbackTelHref;
  const phoneText = displayPhoneFromTel(phoneLink);
  const restaurantMenuExternal = /^https?:\/\//i.test(restaurantMenuHref);

  const [reservationOpen, setReservationOpen] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");

  const menuHighlights = [
    "Holzofenpizza",
    "Hausgemachte Pasta",
    "Antipasti",
    "Desserts",
  ] as const;

  const reservationBullets = [
    "Gewünschtes Datum und Uhrzeit",
    "Anzahl der Gäste",
    "Name und Rückrufnummer",
    "Sonderwünsche oder größere Gruppe",
  ] as const;

  const orderingHighlights = [
    "Direkt online bestellen für Abholung im Restaurant oder Lieferung",
    "Aktuelle Verfügbarkeit und Zeiten direkt im Bestellmenü",
    "Live-Bestellstatus nach der Aufgabe",
  ] as const;

  return (
    <>
      <div
        id="reservations"
        className="scroll-mt-[max(0.75rem,calc(var(--site-header-h,5.25rem)+0.5rem))]"
      >
      <section className="relative isolate overflow-hidden bg-stone-950 py-18 text-white sm:py-24">
        <Image
          src="https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=2200&q=80"
          alt=""
          fill
          className="-z-30 object-cover opacity-35"
          sizes="100vw"
        />
        <div
          className="pointer-events-none absolute inset-0 -z-20 bg-[linear-gradient(110deg,rgba(12,10,9,0.96)_0%,rgba(28,25,23,0.86)_42%,rgba(69,26,3,0.66)_100%)]"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-40 bg-linear-to-b from-black/60 to-transparent"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-48 bg-linear-to-t from-black/70 to-transparent"
          aria-hidden
        />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-14 max-w-3xl text-center sm:mb-16">
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-amber-200">
              Speisekarte, Lieferung & Reservierung
            </p>
            <h2 className="font-serif text-[clamp(2.15rem,4vw+0.75rem,3.8rem)] font-medium leading-[1.04] tracking-tight text-white">
              Einfach planen, entspannt genießen.
            </h2>
            <p className="mt-5 text-base leading-relaxed text-stone-200 sm:text-lg">
              Öffne die Restaurant-Speisekarte, bestelle zur Abholung oder Lieferung, oder reserviere deinen Tisch.
            </p>
          </div>

            <SplitBlock
              visual={
                <SectionVisual
                  src="https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=1400&q=80"
                  alt="Frisch gebackene Pizza aus dem Ofen"
                  label="Restaurant"
                  Icon={IconMenu}
                />
              }
            >
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-amber-200">
                Restaurant
              </p>
              <h3 className="mt-4 font-serif text-4xl font-medium leading-tight text-white sm:text-5xl">
                Restaurant-Menü
              </h3>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-stone-200 sm:text-lg">
                Italienische Klassiker, Hauspizzen, Pasta, Antipasti und Desserts direkt am Tisch serviert. Öffne die Speisekarte als PDF und sieh dir die aktuelle Karte in Ruhe an.
              </p>
              <a
                href={restaurantMenuHref}
                {...(restaurantMenuExternal
                  ? { target: "_blank", rel: "noreferrer" }
                  : {})}
                className="mt-7 inline-flex w-full items-center justify-center rounded-full bg-[#8f0f14] px-6 py-3.5 text-base font-semibold text-white shadow-[0_14px_32px_rgba(143,15,20,0.28)] transition hover:bg-[#7a0d11] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-100 sm:w-auto"
              >
                Speisekarte öffnen
              </a>
              <ul className="mt-8 grid gap-3 text-sm leading-relaxed text-stone-200 sm:grid-cols-2">
                {menuHighlights.map((item) => (
                  <li key={item} className="flex gap-3">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-300" aria-hidden />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </SplitBlock>
        </div>
      </section>

      <section className="relative isolate overflow-hidden bg-[#5c1014] py-18 text-white sm:py-24">
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_14%_18%,rgba(251,191,36,0.2),transparent_32%),radial-gradient(circle_at_86%_78%,rgba(28,8,8,0.55),transparent_42%)]"
          aria-hidden
        />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <SplitBlock
              reverse
              visual={
                <SectionVisual
                  src="https://images.unsplash.com/photo-1604382354936-07c5d9983bd3?auto=format&fit=crop&w=1400&q=80"
                  alt="Pizza im Karton zur Abholung oder Lieferung"
                  label="Abholung & Lieferung"
                  Icon={IconDelivery}
                />
              }
            >
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-amber-200">
                Online bestellen
              </p>
              <h3 className="mt-4 font-serif text-4xl font-medium leading-tight text-white sm:text-5xl">
                Lieferung & Abholung
              </h3>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-stone-200 sm:text-lg">
                Bestelle frische Pizza, Pasta und mehr direkt online: zur Abholung im Restaurant oder bequem zur Lieferung, ohne Umwege.
              </p>
              <a
                href="/bestellen"
                className="mt-7 inline-flex w-full items-center justify-center rounded-full bg-amber-100 px-6 py-3.5 text-base font-semibold text-red-950 shadow-[0_14px_32px_rgba(0,0,0,0.18)] transition hover:bg-amber-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-100 sm:w-auto"
              >
                Jetzt online bestellen
              </a>
              <ul className="mt-8 grid gap-3 text-sm leading-relaxed text-stone-200">
                {orderingHighlights.map((item) => (
                  <li key={item} className="flex gap-3">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-300" aria-hidden />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-8">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-100">
                  Telefonisch bestellen
                </p>
                <a
                  href={phoneLink}
                  className="mt-3 inline-flex items-center gap-2 font-serif text-2xl font-medium text-white underline-offset-4 transition hover:text-amber-100 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-100/70"
                >
                  <IconPhone className="h-5 w-5 shrink-0 text-amber-100" aria-hidden />
                  {phoneText}
                </a>
                <p className="mt-2 text-sm text-stone-300">
                  Lieber persönlich? Ruf uns für Abholung oder Lieferung an.
                </p>
              </div>
              <p className="mt-5 text-sm text-stone-300">
                <span>Alternativ auch über </span>
                <a
                  href={lieferandoUrl}
                  target="_blank"
                  rel="external noopener noreferrer"
                  className="font-semibold text-amber-100 underline underline-offset-4 transition hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-100/70"
                >
                  Lieferando
                </a>
              </p>
            </SplitBlock>
        </div>
      </section>

      <section className="relative isolate overflow-hidden border-b border-stone-900/20 bg-[#241910] py-18 text-white sm:py-24">
        <Image
          src="https://images.unsplash.com/photo-1466978913421-dad2ebd01d17?auto=format&fit=crop&w=2200&q=80"
          alt=""
          fill
          className="-z-30 object-cover opacity-30"
          sizes="100vw"
        />
        <div
          className="pointer-events-none absolute inset-0 -z-20 bg-[linear-gradient(120deg,rgba(36,25,16,0.94)_0%,rgba(68,42,18,0.82)_48%,rgba(92,48,16,0.7)_100%)]"
          aria-hidden
        />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <SplitBlock
              visual={
                <SectionVisual
                  src="https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1400&q=80"
                  alt="Gedeckter Tisch im Restaurant"
                  label="Reservierung"
                  Icon={IconTable}
                />
              }
            >
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-amber-200">
                Reservierung
              </p>
              <h3 className="mt-4 font-serif text-4xl font-medium leading-tight text-white sm:text-5xl">
                Tisch reservieren
              </h3>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-stone-200 sm:text-lg">
                Reserviere deinen Tisch bequem online mit Datum, Uhrzeit und Personen. Alternativ erreichst du uns jederzeit telefonisch.
              </p>
              <button
                type="button"
                onClick={() => setReservationOpen(true)}
                className="mt-7 inline-flex w-full items-center justify-center rounded-full bg-[#8f0f14] px-6 py-3.5 text-base font-semibold text-white shadow-[0_14px_32px_rgba(143,15,20,0.28)] transition hover:bg-[#7a0d11] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-100 sm:w-auto"
              >
                Tisch reservieren
              </button>
              <div className="mt-8 grid gap-6 sm:grid-cols-2">
                <div>
                  <p className="font-serif text-2xl font-medium text-white">Bitte angeben</p>
                  <ul className="mt-4 grid gap-3 text-sm leading-relaxed text-stone-200">
                    {reservationBullets.map((item) => (
                      <li key={item} className="flex gap-3">
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-300" aria-hidden />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="font-serif text-2xl font-medium text-white">Gut zu wissen</p>
                  <p className="mt-3 text-sm leading-relaxed text-stone-300">
                    Für Wochenenden und größere Gruppen empfehlen wir eine frühe Reservierung. Für Anfragen am selben Tag ist ein Anruf am zuverlässigsten.
                  </p>
                </div>
              </div>
              <div className="mt-8">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-100">
                  Telefonisch reservieren
                </p>
                <a
                  href={phoneLink}
                  className="mt-3 inline-flex items-center gap-2 font-serif text-2xl font-medium text-white underline-offset-4 transition hover:text-amber-100 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-100/70"
                >
                  <IconPhone className="h-5 w-5 shrink-0 text-amber-100" aria-hidden />
                  {phoneText}
                </a>
                <p className="mt-2 text-sm text-stone-300">
                  Lieber persönlich? Ruf uns für deine Reservierung an.
                </p>
              </div>
            </SplitBlock>
        </div>
      </section>
      </div>

      <OrderingReservationCheckout
        open={reservationOpen}
        onRequestClose={() => setReservationOpen(false)}
        hours={hours}
        slotIntervalMinutes={slotIntervalMinutes}
        restaurant={restaurant}
        telHref={telHref}
        customerName={customerName}
        setCustomerName={setCustomerName}
        customerPhone={customerPhone}
        setCustomerPhone={setCustomerPhone}
        customerEmail={customerEmail}
        setCustomerEmail={setCustomerEmail}
      />
    </>
  );
}
