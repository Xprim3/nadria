import {
  formatReservationDateDe,
  formatReservationTimeDe,
} from "@/lib/email/format-de";

export type ReservationConfirmationInput = {
  customerName: string;
  reservationNumber: string;
  reservationDate: string;
  reservationTime: string;
  partySize: number;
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

  const subject = "Deine Reservierung bei Pizzeria Adria ist bestätigt";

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
    "Pizzeria Adria",
    "Trier-Quint",
  ].join("\n");

  const html = `
<p>Hallo ${escapeHtml(input.customerName)},</p>
<p>wir haben deine Tischreservierung bestätigt.</p>
<ul>
  <li><strong>Reservierungsnummer:</strong> ${escapeHtml(input.reservationNumber)}</li>
  <li><strong>Datum:</strong> ${escapeHtml(dateLabel)}</li>
  <li><strong>Uhrzeit:</strong> ${escapeHtml(timeLabel)}</li>
  <li><strong>Personen:</strong> ${escapeHtml(party)}</li>
</ul>
<p>Wir freuen uns auf deinen Besuch.</p>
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
