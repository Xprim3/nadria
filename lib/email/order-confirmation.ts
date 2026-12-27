import { formatPriceCentsDe } from "@/lib/email/format-de";
import type { FulfillmentType } from "@/lib/ordering/types";

export type OrderConfirmationInput = {
  customerName: string;
  orderNumber: string;
  fulfillmentType: FulfillmentType;
  estimatedMinutes: number | null;
  subtotalCents: number;
  deliveryFeeCents: number;
  totalCents: number;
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
  const etaLine =
    input.estimatedMinutes != null && input.estimatedMinutes > 0
      ? `Geschätzte Zeit: ca. ${input.estimatedMinutes} Minuten`
      : null;

  const subject = "Deine Bestellung bei Pizzeria Adria ist bestätigt";

  const detailLines = [
    `Bestellnummer: ${input.orderNumber}`,
    `Art: ${fulfillmentLabel}`,
    ...(etaLine ? [etaLine] : []),
    `Zwischensumme: ${formatPriceCentsDe(input.subtotalCents)}`,
    ...(input.fulfillmentType === "delivery"
      ? [`Liefergebühr: ${formatPriceCentsDe(input.deliveryFeeCents)}`]
      : []),
    `Gesamt: ${formatPriceCentsDe(input.totalCents)}`,
  ];

  const text = [
    `Hallo ${input.customerName},`,
    "",
    "wir haben deine Bestellung angenommen und bereiten sie zu.",
    "",
    ...detailLines,
    "",
    "Vielen Dank und guten Appetit!",
    "",
    "Pizzeria Adria",
    "Trier-Quint",
  ].join("\n");

  const htmlDetails = detailLines
    .map((line) => {
      const [label, ...rest] = line.split(": ");
      const value = rest.join(": ");
      return `<li><strong>${escapeHtml(label)}:</strong> ${escapeHtml(value)}</li>`;
    })
    .join("\n  ");

  const html = `
<p>Hallo ${escapeHtml(input.customerName)},</p>
<p>wir haben deine Bestellung angenommen und bereiten sie zu.</p>
<ul>
  ${htmlDetails}
</ul>
<p>Vielen Dank und guten Appetit!</p>
<p>Pizzeria Adria<br/>Trier-Quint</p>
`.trim();

  return { subject, html, text };
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
