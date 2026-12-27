import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:3000";
const OUT_DIR = process.env.OUT_DIR ?? "/opt/cursor/artifacts/homepage-restyle";
const WIDTHS = [390, 768, 1440];

const HOMEPAGE_LAB_PROMO_DISMISS_SIGNATURE =
  "live-christmas|live-menu|live-pizza";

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
    await page.waitForTimeout(800);

    await page.locator("header").screenshot({
      path: path.join(OUT_DIR, `qissa-header-top-${width}.png`),
    });

    await page.evaluate(() => window.scrollTo({ top: 240, behavior: "instant" }));
    await page.waitForTimeout(400);
    await page.locator("header").screenshot({
      path: path.join(OUT_DIR, `qissa-header-scrolled-${width}.png`),
    });
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.waitForTimeout(300);

    const heroH = Math.round(height * (width === 390 ? 0.94 : 0.9));
    await page.locator("#hero").screenshot({
      path: path.join(OUT_DIR, `qissa-hero-${width}.png`),
      clip: { x: 0, y: 0, width, height: heroH },
    });

    if (width === 1440) {
      await page.getByRole("button", { name: "Menü öffnen" }).click();
      await page.waitForTimeout(450);
      await page.screenshot({
        path: path.join(OUT_DIR, "qissa-menu-open-1440.png"),
        fullPage: false,
      });
    }

    await page.close();
  }

  await browser.close();
  console.log(`Saved Qissa header captures to ${OUT_DIR}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});