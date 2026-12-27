import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:3055";
const WIDTHS = [390, 768, 1440];
const HOMEPAGE_LAB_PROMO_DISMISS_SIGNATURE =
  "live-christmas|live-menu|live-pizza";

async function main() {
  const browser = await chromium.launch();
  let failed = false;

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
    await page.waitForTimeout(2000);
    const metrics = await page.evaluate(() => ({
      scrollY: window.scrollY,
      topInView: (() => {
        const hero = document.getElementById("top");
        if (!hero) return null;
        const rect = hero.getBoundingClientRect();
        return rect.top >= -8 && rect.top <= 120;
      })(),
    }));
    const ok = metrics.scrollY < 4 && metrics.topInView !== false;
    console.log(JSON.stringify({ width, ok, ...metrics }));
    if (!ok) failed = true;
    await page.close();
  }

  await browser.close();
  if (failed) process.exit(1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});