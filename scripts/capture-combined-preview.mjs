import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:3000";
const OUT_DIR = process.env.OUT_DIR ?? "/opt/cursor/artifacts/homepage-restyle";
const WIDTHS = [390, 768, 1440];

const HOMEPAGE_LAB_PROMO_DISMISS_SIGNATURE =
  "live-christmas|live-menu|live-pizza";

async function scrollTo(page, id) {
  await page.evaluate((sectionId) => {
    const el = document.getElementById(sectionId);
    if (!el) return;
    const header = document.querySelector("header");
    const offset = (header?.getBoundingClientRect().height ?? 72) + 12;
    const top = el.getBoundingClientRect().top + window.scrollY - offset;
    window.scrollTo({ top: Math.max(0, top), behavior: "instant" });
  }, id);
  await page.waitForTimeout(450);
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

    await page.goto(`${BASE}/homepage-lab`, { waitUntil: "networkidle", timeout: 120000 });
    await page.waitForTimeout(1000);

    await page.locator("header").screenshot({
      path: path.join(OUT_DIR, `combined-header-${width}.png`),
    });

    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.waitForTimeout(400);
    const heroH = width === 390 ? Math.round(height * 0.92) : Math.round(height * 0.88);
    await page.locator("#hero").screenshot({
      path: path.join(OUT_DIR, `combined-hero-${width}.png`),
      clip: { x: 0, y: 0, width, height: heroH },
    });

    await scrollTo(page, "contact");
    await page.locator("#contact").screenshot({
      path: path.join(OUT_DIR, `combined-contact-${width}.png`),
    });

    await scrollTo(page, "footer");
    await page.locator("#footer").screenshot({
      path: path.join(OUT_DIR, `combined-footer-${width}.png`),
    });

    await page.close();
  }

  await browser.close();
  console.log(`Saved combined preview screenshots to ${OUT_DIR}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});