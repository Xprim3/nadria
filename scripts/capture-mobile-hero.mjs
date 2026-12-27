import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:3000";
const OUT_DIR = process.env.OUT_DIR ?? "/opt/cursor/artifacts/homepage-restyle";

const HOMEPAGE_LAB_PROMO_DISMISS_SIGNATURE =
  "live-christmas|live-menu|live-pizza";

const VIEWPORTS = [
  { width: 375, height: 812 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
  { width: 768, height: 1024 },
  { width: 1440, height: 900 },
];

async function dismissPromo(page) {
  const dialog = page.getByRole("dialog");
  if (!(await dialog.count())) return;
  const close = page.getByRole("button", { name: /schließen|close/i });
  if (await close.count()) {
    await close.first().click({ timeout: 5000, force: true }).catch(() => {});
    await dialog.waitFor({ state: "hidden", timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(300);
  }
}

async function readHeroMetrics(page) {
  return page.evaluate(() => {
    const hero = document.getElementById("hero");
    const frame = hero?.querySelector(".hero-interior-frame");
    if (!hero || !frame) return null;
    const heroRect = hero.getBoundingClientRect();
    const frameRect = frame.getBoundingClientRect();
    const frameAfter = frame;
    const afterStyle = getComputedStyle(frameAfter, "::after");
    const afterHeight = Number.parseFloat(afterStyle.height) || 0;
    const vh = window.innerHeight;
    const heroLogo = hero?.querySelector(
      ".hero-mobile-gold-logo, .hero-desktop-gold-logo",
    );
    return {
      heroHeight: heroRect.height,
      viewportHeight: vh,
      heroCoversViewport: Math.abs(heroRect.height - vh) < 4,
      frameHeight: frameRect.height,
      frameCoversHero: frameRect.height >= heroRect.height - 2,
      afterHeightPx: afterHeight,
      afterMatchesHero: Math.abs(afterHeight - heroRect.height) < 4,
      heroHasLogo: heroLogo != null,
    };
  });
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const browser = await chromium.launch();

  for (const { width, height } of VIEWPORTS) {
    const page = await browser.newPage({ viewport: { width, height } });
    await page.addInitScript((signature) => {
      localStorage.setItem(
        "adriade-promo-modal-dismiss",
        JSON.stringify({ at: Date.now(), signature, path: signature }),
      );
    }, HOMEPAGE_LAB_PROMO_DISMISS_SIGNATURE);
    await page.goto(`${BASE}/homepage-lab`, { waitUntil: "networkidle", timeout: 120000 });
    await dismissPromo(page);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));

    const metrics = await readHeroMetrics(page);
    if (!metrics) throw new Error(`Hero metrics missing at ${width}px`);

    if (width <= 1024) {
      if (!metrics.afterMatchesHero) {
        throw new Error(
          `::after should match hero height at ${width}px: after=${metrics.afterHeightPx} hero=${metrics.heroHeight}`,
        );
      }
    }

    if (width <= 430) {
      if (!metrics.heroCoversViewport) {
        throw new Error(
          `Expected full-viewport mobile hero at ${width}px: hero=${metrics.heroHeight} vh=${metrics.viewportHeight}`,
        );
      }
      if (!metrics.frameCoversHero) {
        throw new Error(`Video frame should cover hero at ${width}px`);
      }
      if (metrics.heroHasLogo) {
        throw new Error(`Hero gold logo should be removed at ${width}px`);
      }
    }

    await page.locator("#hero").screenshot({
      path: path.join(OUT_DIR, `hero-${width}.png`),
    });
    console.log(JSON.stringify({ width, ...metrics }));
    await page.close();
  }

  await browser.close();
  console.log(`Saved hero screenshots to ${OUT_DIR}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});