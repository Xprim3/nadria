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
    await page.waitForTimeout(1200);

    const cropHeight = Math.round(
      width === 390 ? height * 0.38 : width === 768 ? height * 0.34 : height * 0.32,
    );

    if (width >= 1024) {
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
      await page.waitForTimeout(400);
      await page.screenshot({
        path: path.join(OUT_DIR, `hero-about-fade-${width}.png`),
        clip: {
          x: 0,
          y: height - cropHeight,
          width,
          height: cropHeight,
        },
      });
    } else {
      const scrollY = await page.evaluate(({ vh }) => {
        const hero = document.getElementById("hero");
        const about = document.getElementById("about");
        if (!hero || !about) return 0;
        const heroBottom = hero.getBoundingClientRect().bottom + window.scrollY;
        return Math.max(0, heroBottom - vh * 0.52);
      }, { vh: height });
      await page.evaluate((y) => {
        window.scrollTo({ top: y, behavior: "instant" });
      }, scrollY);
      await page.waitForTimeout(500);
      await page.screenshot({
        path: path.join(OUT_DIR, `hero-about-fade-${width}.png`),
        clip: { x: 0, y: 0, width, height: cropHeight },
      });
    }

    await page.close();
  }

  await browser.close();
  console.log(`Saved hero→about fade crops to ${OUT_DIR}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});