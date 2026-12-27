/**
 * Preview-only: render themed confirmation email HTML with example data
 * and screenshot at phone (390) and desktop (~720). Does not send mail.
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { buildOrderConfirmationEmail } from "../lib/email/order-confirmation";
import { buildReservationConfirmationEmail } from "../lib/email/reservation-confirmation";

const ROOT = path.resolve(__dirname, "..");
const OUT_DIR =
  process.env.OUT_DIR ?? "/opt/cursor/artifacts/confirmation-emails";
const LOGO_FILE = path.join(ROOT, "public/images/email/logo-gold.png");
const logoUrl = pathToFileURL(LOGO_FILE).href;

const samples = [
  {
    id: "reservation",
    widths: [390, 720] as const,
    build: () =>
      buildReservationConfirmationEmail({
        customerName: "Maria Beispiel",
        reservationNumber: "R-1042",
        reservationDate: "2026-12-27",
        reservationTime: "19:00:00",
        partySize: 2,
        logoUrl,
      }),
  },
  {
    id: "order-delivery",
    widths: [390, 720] as const,
    build: () =>
      buildOrderConfirmationEmail({
        customerName: "Maria Beispiel",
        orderNumber: "A-2088",
        fulfillmentType: "delivery",
        estimatedMinutes: 45,
        subtotalCents: 2480,
        deliveryFeeCents: 250,
        totalCents: 2730,
        logoUrl,
      }),
  },
  {
    id: "order-pickup",
    widths: [390, 720] as const,
    build: () =>
      buildOrderConfirmationEmail({
        customerName: "Maria Beispiel",
        orderNumber: "A-2089",
        fulfillmentType: "pickup",
        estimatedMinutes: 25,
        subtotalCents: 1890,
        deliveryFeeCents: 0,
        totalCents: 1890,
        logoUrl,
      }),
  },
] as const;

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const browser = await chromium.launch();

  for (const sample of samples) {
    const built = sample.build();
    const htmlPath = path.join(OUT_DIR, `${sample.id}.html`);
    await writeFile(htmlPath, built.html, "utf8");

    for (const width of sample.widths) {
      const page = await browser.newPage({
        viewport: { width, height: 1200 },
        deviceScaleFactor: 2,
      });
      await page.goto(pathToFileURL(htmlPath).href, {
        waitUntil: "load",
        timeout: 60_000,
      });
      await page.waitForSelector('img[alt="Pizzeria Adria"]');
      await page.waitForTimeout(300);
      const shotPath = path.join(OUT_DIR, `${sample.id}-${width}.png`);
      await page.screenshot({
        path: shotPath,
        fullPage: true,
        animations: "disabled",
      });
      console.log(JSON.stringify({ id: sample.id, width, htmlPath, shotPath }));
      await page.close();
    }
  }

  await browser.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
