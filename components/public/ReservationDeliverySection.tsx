"use client";

import { OrderingReservationCheckout } from "@/components/ordering/OrderingCheckoutFlow";
import type { OrderingReservationRestaurant } from "@/lib/data/ordering-storefront";
import type { HoursRow } from "@/lib/ordering/hours";
import { useState, type ComponentType, type SVGProps } from "react";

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

function IconBadge({
  label,
  Icon,
  dark = false,
}: {
  label: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  dark?: boolean;
}) {
  return (
    <div className="flex items-center gap-3">
      <div
        className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-2xl shadow-sm ${
          dark ? "bg-amber-100 text-red-900" : "bg-stone-950 text-amber-100"
        }`}
        aria-hidden
      >
        <Icon className="h-7 w-7" />
      </div>
      <p
        className={`text-xs font-semibold uppercase tracking-[0.28em] ${
          dark ? "text-amber-100" : "text-stone-950"
        }`}
      >
        {label}
      </p>
    </div>
  );
}

export function ReservationDeliverySection({
  telHref,
  hours,
  slotIntervalMinutes,
  restaurant,
}: {
  telHref: string | null;
  hours: HoursRow[];
  slotIntervalMinutes: number;
  restaurant: OrderingReservationRestaurant;
}) {
  const phoneLink = telHref ?? fallbackTelHref;
  const phoneText = displayPhoneFromTel(phoneLink);

  const [reservationOpen, setReservationOpen] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");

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
      <section
        id="reservations"
        className="relative isolate scroll-mt-[max(0.75rem,calc(var(--site-header-h,5.25rem)+0.5rem))] overflow-hidden border-b border-stone-200/80 bg-[#fff8f3] py-18 text-stone-950 sm:py-24"
      >
        <div
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_16%_20%,rgba(217,119,6,0.1),transparent_30%),radial-gradient(circle_at_86%_74%,rgba(127,29,29,0.08),transparent_34%)]"
          aria-hidden
        />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-12 max-w-3xl text-center sm:mb-14">
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-amber-800">
              Reservierung & Lieferung
            </p>
            <h2 className="font-serif text-[clamp(2.15rem,4vw+0.75rem,3.8rem)] font-medium leading-[1.04] tracking-tight text-stone-950">
              Einfach planen, entspannt genießen.
            </h2>
            <p className="mt-5 text-base leading-relaxed text-stone-600 sm:text-lg">
              Ob Tischreservierung, Abholung oder Lieferung: Hier findest du auf einen Blick, wie du uns am schnellsten erreichst.
            </p>
          </div>

          <div className="grid items-stretch gap-6 lg:grid-cols-2 lg:gap-8">
            <article className="relative flex flex-col overflow-hidden rounded-4xl border border-white/80 bg-white/90 p-6 shadow-[0_24px_80px_rgba(68,64,60,0.11)] ring-1 ring-stone-900/3 backdrop-blur-sm sm:p-8 lg:p-10">
              <div
                className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-amber-200/40 blur-3xl"
                aria-hidden
              />
              <div className="relative flex flex-1 flex-col">
                <IconBadge label="Reservierung" Icon={IconTable} />
                <h3 className="mt-4 font-serif text-4xl font-medium leading-tight text-stone-950 sm:text-5xl">
                  Tisch reservieren
                </h3>
                <p className="mt-5 text-base leading-relaxed text-stone-600 sm:text-lg">
                  Reserviere deinen Tisch bequem online mit Datum, Uhrzeit und Personen. Alternativ erreichst du uns jederzeit telefonisch.
                </p>

                <button
                  type="button"
                  onClick={() => setReservationOpen(true)}
                  className="mt-7 inline-flex w-full items-center justify-center rounded-full bg-[#8f0f14] px-5 py-3.5 text-base font-semibold text-white shadow-[0_14px_32px_rgba(143,15,20,0.28)] transition hover:bg-[#7a0d11] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8f0f14]"
                >
                  Tisch reservieren
                </button>

                <div className="mt-8 border-t border-stone-200/80 pt-8">
                  <p className="font-serif text-2xl font-medium text-stone-950">Bitte angeben</p>
                  <ul className="mt-4 grid gap-3 text-sm leading-relaxed text-stone-700">
                    {reservationBullets.map((item) => (
                      <li key={item} className="flex gap-3">
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-700" aria-hidden />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-8 border-t border-stone-200/80 pt-8">
                  <p className="font-serif text-2xl font-medium text-stone-950">Gut zu wissen</p>
                  <p className="mt-3 text-sm leading-relaxed text-stone-600">
                    Für Wochenenden und größere Gruppen empfehlen wir eine frühe Reservierung. Für Anfragen am selben Tag ist ein Anruf am zuverlässigsten.
                  </p>
                </div>

                <div className="mt-8 border-t border-stone-200/80 pt-8">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-900">
                    Telefonisch reservieren
                  </p>
                  <a
                    href={phoneLink}
                    className="mt-3 inline-flex items-center gap-2 font-serif text-2xl font-medium text-red-900 underline-offset-4 transition hover:text-red-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-800/40 sm:text-3xl"
                  >
                    <IconPhone className="h-5 w-5 shrink-0 text-red-800" aria-hidden />
                    {phoneText}
                  </a>
                  <p className="mt-2 text-sm text-stone-600">
                    Lieber persönlich? Ruf uns für deine Reservierung an.
                  </p>
                </div>
              </div>
            </article>

            <article className="relative flex flex-col overflow-hidden rounded-4xl border border-red-900/20 bg-red-950 p-6 text-white shadow-[0_24px_80px_rgba(127,29,29,0.2)] ring-1 ring-red-900/20 sm:p-8 lg:p-10">
              <div
                className="pointer-events-none absolute -right-20 top-10 h-56 w-56 rounded-full bg-amber-300/20 blur-3xl"
                aria-hidden
              />
              <div
                className="pointer-events-none absolute bottom-0 left-0 h-28 w-full bg-linear-to-t from-red-800/30 to-transparent"
                aria-hidden
              />
              <div className="relative flex flex-1 flex-col">
                <IconBadge label="Online bestellen" Icon={IconDelivery} dark />
                <h3 className="mt-4 font-serif text-4xl font-medium leading-tight sm:text-5xl">
                  Lieferung & Abholung
                </h3>
                <p className="mt-5 text-base leading-relaxed text-red-50/90 sm:text-lg">
                  Bestelle frische Pizza, Pasta und mehr direkt online: zur Abholung im Restaurant oder bequem zur Lieferung, ohne Umwege.
                </p>

                <a
                  href="/bestellen"
                  className="mt-7 inline-flex w-full items-center justify-center rounded-full bg-amber-100 px-5 py-3.5 text-base font-semibold text-red-950 shadow-[0_14px_32px_rgba(0,0,0,0.18)] transition hover:bg-amber-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-100"
                >
                  Jetzt online bestellen
                </a>

                <ul className="mt-8 grid gap-4 border-t border-white/15 pt-8 text-sm leading-relaxed text-red-50/85">
                  {orderingHighlights.map((item) => (
                    <li key={item} className="flex gap-3">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-300" aria-hidden />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-8 border-t border-white/15 pt-8">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-100">
                    Telefonisch bestellen
                  </p>
                  <a
                    href={phoneLink}
                    className="mt-3 inline-flex items-center gap-2 font-serif text-2xl font-medium text-white underline-offset-4 transition hover:text-amber-100 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-100/70 sm:text-3xl"
                  >
                    <IconPhone className="h-5 w-5 shrink-0 text-amber-100" aria-hidden />
                    {phoneText}
                  </a>
                  <p className="mt-2 text-sm text-red-50/75">
                    Lieber persönlich? Ruf uns für Abholung oder Lieferung an.
                  </p>
                </div>

                <p className="mt-auto border-t border-white/15 pt-6 text-center text-sm text-red-50/80">
                  <span className="text-red-50/70">Alternativ auch über </span>
                  <a
                    href={lieferandoUrl}
                    target="_blank"
                    rel="external noopener noreferrer"
                    className="font-semibold text-amber-100 underline underline-offset-4 transition hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-100/70"
                  >
                    Lieferando
                  </a>
                </p>
              </div>
            </article>
          </div>
        </div>
      </section>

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