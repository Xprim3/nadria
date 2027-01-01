import { restaurantProfile,type RestaurantProfile } from "@/lib/restaurant-profile";
import {
  formatReservationDateDe,
  formatReservationTimeDe,
} from "@/lib/email/format-de";
import {
  buildConfirmationTextFooter,
  buildThemedConfirmationHtml,
  resolveConfirmationEmailLogoUrl,
} from "@/lib/email/theme";

export type ReservationConfirmationInput = {
  restaurant?:RestaurantProfile;
  customerName: string;
  reservationNumber: string;
  reservationDate: string;
  reservationTime: string;
  partySize: number;
  /** Absolute logo URL override (preview / tests). */
  logoUrl?: string;
};

export type BuiltEmail = {
  subject: string;
  html: string;
  text: string;
};

export function buildReservationConfirmationEmail(
  input: ReservationConfirmationInput,
): BuiltEmail {
  const dateLabel = formatReservationDateDe(input.reservationDate);
  const timeLabel = formatReservationTimeDe(input.reservationTime);
  const party =
    input.partySize === 1 ? "1 Person" : `${input.partySize} Personen`;

  const restaurant=input.restaurant??restaurantProfile();
  const subject = `Deine Reservierung bei ${restaurant.name} ist bestätigt`;
  const logoUrl =
    input.logoUrl ??
    resolveConfirmationEmailLogoUrl() ??
    "https://example.invalid/images/email/logo-gold.png";

  const text = [
    `Hallo ${input.customerName},`,
    "",
    "wir haben deine Tischreservierung bestätigt.",
    "",
    `Reservierungsnummer: ${input.reservationNumber}`,
    `Datum: ${dateLabel}`,
    `Uhrzeit: ${timeLabel}`,
    `Personen: ${party}`,
    "",
    "Wir freuen uns auf deinen Besuch.",
    "",
    buildConfirmationTextFooter(restaurant),
  ].join("\n");

  const html = buildThemedConfirmationHtml({
    eyebrow: "Reservierung",
    headline: "Tisch reserviert",
    greetingName: input.customerName,
    intro: "wir haben deine Tischreservierung bestätigt.",
    closing: "Wir freuen uns auf deinen Besuch.",
    logoUrl,
    restaurant,
    preheader: `Deine Tischreservierung bei ${restaurant.name} ist bestätigt.`,
    rows: [
      { label: "Reservierungsnummer", value: input.reservationNumber },
      { label: "Datum", value: dateLabel },
      { label: "Uhrzeit", value: timeLabel },
      { label: "Personen", value: party },
    ],
  });

  return { subject, html, text };
}
