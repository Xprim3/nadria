import { restaurantProfile,type RestaurantProfile } from "@/lib/restaurant-profile";
import { formatPriceCentsDe } from "@/lib/email/format-de";
import {
  buildConfirmationTextFooter,
  buildThemedConfirmationHtml,
  resolveConfirmationEmailLogoUrl,
  type EmailDetailRow,
} from "@/lib/email/theme";
import type { FulfillmentType } from "@/lib/ordering/types";

export type OrderConfirmationInput = {
  restaurant?:RestaurantProfile;
  customerName: string;
  orderNumber: string;
  fulfillmentType: FulfillmentType;
  estimatedMinutes: number | null;
  subtotalCents: number;
  deliveryFeeCents: number;
  totalCents: number;
  /** Absolute logo URL override (preview / tests). */
  logoUrl?: string;
};

export type BuiltEmail = {
  subject: string;
  html: string;
  text: string;
};

export function buildOrderConfirmationEmail(
  input: OrderConfirmationInput,
): BuiltEmail {
  const fulfillmentLabel =
    input.fulfillmentType === "delivery" ? "Lieferung" : "Abholung";
  const etaValue =
    input.estimatedMinutes != null && input.estimatedMinutes > 0
      ? `ca. ${input.estimatedMinutes} Minuten`
      : null;

  const restaurant=input.restaurant??restaurantProfile();
  const subject = `Deine Bestellung bei ${restaurant.name} ist bestätigt`;
  const logoUrl =
    input.logoUrl ??
    resolveConfirmationEmailLogoUrl() ??
    "https://example.invalid/images/email/logo-gold.png";

  const rows: EmailDetailRow[] = [
    { label: "Bestellnummer", value: input.orderNumber },
    { label: "Art", value: fulfillmentLabel },
  ];
  if (etaValue) {
    rows.push({ label: "Geschätzte Zeit", value: etaValue });
  }
  rows.push({
    label: "Zwischensumme",
    value: formatPriceCentsDe(input.subtotalCents),
  });
  if (input.fulfillmentType === "delivery") {
    rows.push({
      label: "Liefergebühr",
      value: formatPriceCentsDe(input.deliveryFeeCents),
    });
  }
  rows.push({
    label: "Gesamt",
    value: formatPriceCentsDe(input.totalCents),
    emphasize: input.fulfillmentType === "delivery",
  });

  const detailLines = rows.map((row) => `${row.label}: ${row.value}`);

  const text = [
    `Hallo ${input.customerName},`,
    "",
    "wir haben deine Bestellung angenommen und bereiten sie zu.",
    "",
    ...detailLines,
    "",
    "Vielen Dank und guten Appetit!",
    "",
    buildConfirmationTextFooter(restaurant),
  ].join("\n");

  const html = buildThemedConfirmationHtml({
    eyebrow: "Bestellung",
    headline: "Bestellung bestätigt",
    greetingName: input.customerName,
    intro: "wir haben deine Bestellung angenommen und bereiten sie zu.",
    closing: "Vielen Dank und guten Appetit!",
    logoUrl,
    restaurant,
    preheader: `Deine Bestellung bei ${restaurant.name} ist bestätigt.`,
    rows,
  });

  return { subject, html, text };
}
