"use client";

import Image from "next/image";
import { openReservationModal } from "@/lib/public/reservation-request";
import styles from "./ReservationDeliverySection.module.css";

const lieferandoUrl =
  "https://www.lieferando.de/en/menu/ristorante-pizzeria-adria-trier";
const fallbackTelHref = "tel:+496519664588";
const RESERVATION_DINING_PHOTO_SRC = "/images/about7.jpeg";
/** Decorative photorealistic food-prep backdrop (not a real Adria kitchen photo). */
const DELIVERY_BAND_PHOTO_SRC = "/images/delivery-food-prep.jpg";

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

function CardContent({ image, label, title, accent, action }: {
  image: string;
  label: string;
  title: string;
  accent: string;
  action: string;
}) {
  return (
    <>
      <Image src={image} alt="" fill sizes="(min-width: 800px) 46vw, 100vw" />
      <span className={styles.label}>{label}</span>
      <span className={styles.title}>{title} <em>{accent}</em></span>
      <span className={styles.action}>{action}<span aria-hidden>⟶</span></span>
    </>
  );
}

export function ReservationDeliverySection({ restaurantMenuHref, telHref, orderingEnabled = true }: {
  restaurantMenuHref: string;
  telHref: string | null;
  orderingEnabled?: boolean;
}) {
  const phone = telHref ?? fallbackTelHref;
  const externalMenu = /^https?:\/\//i.test(restaurantMenuHref);
  return (
    <section className={styles.section} aria-label="Speisekarte, Bestellung und Reservierung">
      <div className={styles.grid}>
        <a id="menu" className={styles.card} href={restaurantMenuHref}
          target={externalMenu ? "_blank" : undefined} rel="noopener noreferrer">
          <CardContent image="/images/adria-pasta.jpg" label="À la carte"
            title="Unsere" accent="Speisekarte" action="Speisekarte öffnen" />
        </a>
        <a id="lieferung" className={styles.card}
          href={orderingEnabled ? "/bestellen" : "https://skanom.com/adriatrier"}
          target={orderingEnabled ? undefined : "_blank"} rel="noopener noreferrer">
          <CardContent image={DELIVERY_BAND_PHOTO_SRC} label="Für zu Hause"
            title="Abholung &" accent="Lieferung" action="Jetzt bestellen" />
        </a>
        <button id="reservations" className={styles.card} type="button"
          aria-haspopup="dialog" onClick={openReservationModal}>
          <CardContent image={RESERVATION_DINING_PHOTO_SRC} label="Im Restaurant"
            title="Tisch" accent="reservieren" action="Jetzt reservieren" />
        </button>
      </div>
      <div className={styles.links}>
        <a href={phone}>{displayPhoneFromTel(phone)}</a>
        <a href={lieferandoUrl} target="_blank" rel="noopener noreferrer">Lieferando ↗</a>
      </div>
    </section>
  );
}
