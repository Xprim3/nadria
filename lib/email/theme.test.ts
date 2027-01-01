import assert from "node:assert/strict";
import path from "node:path";
import { describe, it } from "node:test";
import sharp from "sharp";
import { buildOrderConfirmationEmail } from "@/lib/email/order-confirmation";
import { buildReservationConfirmationEmail } from "@/lib/email/reservation-confirmation";
import {
  CONFIRMATION_EMAIL_LOGO_PATH,
  EMAIL_COLORS,
  EMAIL_RESTAURANT,
  resolveConfirmationEmailLogoUrl,
} from "@/lib/email/theme";

const logoUrl = "https://adria.example/images/email/logo-gold.png";

describe("resolveConfirmationEmailLogoUrl", () => {
  it("builds absolute URL from NEXT_PUBLIC_SITE_URL", () => {
    assert.equal(
      resolveConfirmationEmailLogoUrl({
        NEXT_PUBLIC_SITE_URL: "https://adriatrier.de/",
      }),
      `https://adriatrier.de${CONFIRMATION_EMAIL_LOGO_PATH}`,
    );
  });

  it("returns null when site URL is unset", () => {
    assert.equal(resolveConfirmationEmailLogoUrl({}), null);
  });
});

describe("themed confirmation emails", () => {
  it("renders reservation theme without mockup banner or em dashes", () => {
    const email = buildReservationConfirmationEmail({
      customerName: "Maria Beispiel",
      reservationNumber: "R-1042",
      reservationDate: "2026-12-27",
      reservationTime: "19:00:00",
      partySize: 2,
      logoUrl,
    });

    assert.match(email.html, new RegExp(EMAIL_COLORS.outerBg));
    assert.match(email.html, new RegExp(EMAIL_COLORS.panelBg));
    assert.match(email.html, /Reservierung/);
    assert.match(email.html, /Tisch reserviert/);
    assert.match(email.html, /Hallo Maria Beispiel,/);
    assert.match(email.html, /wir haben deine Tischreservierung bestätigt\./);
    assert.match(email.html, /Reservierungsnummer/);
    assert.match(email.html, /R-1042/);
    assert.match(email.html, /Wir freuen uns auf deinen Besuch\./);
    assert.match(email.html, new RegExp(EMAIL_RESTAURANT.addressLine));
    assert.match(email.html, new RegExp(EMAIL_RESTAURANT.phone));
    assert.match(email.html, new RegExp(EMAIL_RESTAURANT.email));
    assert.match(email.html, /src="https:\/\/adria\.example\/images\/email\/logo-gold\.png"/);
    assert.equal((email.html.match(/<img\b/g) ?? []).length, 1);
    assert.match(email.html, /<img[^>]+width="148" height="148"/);
    assert.doesNotMatch(email.html, /Mockup/);
    assert.doesNotMatch(email.html, /—/);
    assert.doesNotMatch(email.html, /<svg/i);
    assert.match(email.text, /Koblenzer Str\. 1F, 54293 Trier/);
  });

  it("renders delivery order theme with Liefergebühr and bold Gesamt", () => {
    const email = buildOrderConfirmationEmail({
      customerName: "Maria Beispiel",
      orderNumber: "A-2088",
      fulfillmentType: "delivery",
      estimatedMinutes: 45,
      subtotalCents: 2480,
      deliveryFeeCents: 250,
      totalCents: 2730,
      logoUrl,
    });

    assert.match(email.html, /Bestellung bestätigt/);
    assert.match(email.html, /Lieferung/);
    assert.match(email.html, /Geschätzte Zeit/);
    assert.match(email.html, /ca\. 45 Minuten/);
    assert.match(email.html, /Liefergebühr/);
    assert.match(email.html, /font-weight:700/);
    assert.match(email.html, /Vielen Dank und guten Appetit!/);
    assert.doesNotMatch(email.html, /Mockup/);
    assert.doesNotMatch(email.html, /—/);
  });

  it("renders pickup order theme without Liefergebühr", () => {
    const email = buildOrderConfirmationEmail({
      customerName: "Maria Beispiel",
      orderNumber: "A-2089",
      fulfillmentType: "pickup",
      estimatedMinutes: 25,
      subtotalCents: 1890,
      deliveryFeeCents: 0,
      totalCents: 1890,
      logoUrl,
    });

    assert.match(email.html, /Abholung/);
    assert.doesNotMatch(email.html, /Liefergebühr/);
    assert.match(email.html, /ca\. 25 Minuten/);
    assert.match(email.text, /Art: Abholung/);
  });
});

describe("confirmation email logo asset", () => {
  it("uses a high-resolution PNG with the panel background", async () => {
    const file = path.join(process.cwd(), "public", CONFIRMATION_EMAIL_LOGO_PATH);
    const { data, info } = await sharp(file)
      .raw()
      .toBuffer({ resolveWithObject: true });
    assert.equal(info.width, info.height);
    assert.ok(info.width >= 148 * 2);
    for (const [x, y] of [
      [0, 0],
      [info.width - 1, 0],
      [0, info.height - 1],
      [info.width - 1, info.height - 1],
    ]) {
      const i = (y * info.width + x) * info.channels;
      const hex = data.subarray(i, i + 3).toString("hex");
      assert.equal(`#${hex}`, EMAIL_COLORS.panelBg);
    }
  });
});

it("uses the supplied restaurant in both confirmation formats and escapes HTML", () => {
  const restaurant = { name: "Roma & Co", phone: "0651 12345", email: "info@example.org", addressLine: "Testweg 7", cityLine: "54293 Trier" };
  const shared = { restaurant, customerName:"Guest", logoUrl };
  for (const mail of [
    buildOrderConfirmationEmail({...shared,orderNumber:"123",fulfillmentType:"pickup",estimatedMinutes:20,subtotalCents:1000,deliveryFeeCents:0,totalCents:1000}),
    buildReservationConfirmationEmail({...shared,reservationNumber:"R-1",reservationDate:"2027-01-01",reservationTime:"18:00",partySize:2})
  ]) {
    assert.ok(mail.subject.includes(restaurant.name));
    assert.ok(mail.html.includes("Roma &amp; Co"));
    for (const field of Object.values(restaurant)) assert.ok(mail.text.includes(field));
    assert.doesNotMatch(mail.text,/Koblenzer/);
  }
});
