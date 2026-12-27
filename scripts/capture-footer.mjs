import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:3055";
const OUT_DIR = process.env.OUT_DIR ?? "/opt/cursor/artifacts/footer";
const WIDTHS = [390, 768, 1440];

const HOMEPAGE_LAB_PROMO_DISMISS_SIGNATURE =
  "live-christmas|live-menu|live-pizza";

async function scrollToSection(page, id) {
  await page.evaluate((sectionId) => {
    const target = document.getElementById(sectionId);
    if (!target) return;
    const header = document.querySelector("header");
    const offset = (header?.getBoundingClientRect().height ?? 72) + 16;
    const top = target.getBoundingClientRect().top + window.scrollY - offset;
    window.scrollTo({ top: Math.max(0, top), behavior: "instant" });
  }, id);
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const browser = await chromium.launch();

  for (const width of WIDTHS) {
    const height = width === 390 ? 844 : 900;
    const page = await browser.newPage({ viewport: { width, height } });
    await page.addInitScript((signature) => {
      localStorage.setItem(
        "adriade-promo-modal-dismiss",
        JSON.stringify({ at: Date.now(), signature, path: signature }),
      );
    }, HOMEPAGE_LAB_PROMO_DISMISS_SIGNATURE);
    await page.goto(`${BASE}/homepage-lab`, { waitUntil: "load", timeout: 120000 });
    await page.waitForTimeout(1200);
    const footer = page.locator("#footer");
    await footer.waitFor({ state: "visible", timeout: 60000 });
    await scrollToSection(page, "footer");
    await page.waitForTimeout(500);
    await footer.screenshot({
      path: path.join(OUT_DIR, `footer-${width}.png`),
    });
    const footerText = await footer.innerText();
    const checks = {
      hasOeffnungszeiten: /Öffnungszeiten/i.test(footerText),
      hasKontaktHeading:
        /Kontakt/i.test(footerText) &&
        /pizzeria@adriatrier\.de|Tisch reservieren/i.test(footerText),
      hasEntdecken: /Entdecken/i.test(footerText),
      hasAgb: /AGB/.test(footerText),
    };
    console.log(JSON.stringify({ width, checks }));
    await page.close();
  }

  await browser.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});