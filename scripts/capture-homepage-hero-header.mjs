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
    const afterH = Number.parseFloat(getComputedStyle(frame, "::after").height) || 0;
    const heroLogo = hero.querySelector(
      ".hero-mobile-gold-logo, .hero-desktop-gold-logo",
    );
    return {
      heroHeight: heroRect.height,
      viewportHeight: window.innerHeight,
      afterMatchesHero: Math.abs(afterH - heroRect.height) < 4,
      heroHasLogo: heroLogo != null,
    };
  });
}

async function readHeaderLogoMetrics(page) {
  return page.evaluate(() => {
    const mark = document.querySelector(".site-header-logo-mark");
    const path = mark?.querySelector("path");
    const header = document.querySelector("header");
    if (!mark || !header || !path) return null;
    const rect = mark.getBoundingClientRect();
    const strokeWidth = Number.parseFloat(getComputedStyle(path).strokeWidth);
    const scale = rect.width / 1181;
    const approxStrokePx = strokeWidth * scale;
    return {
      logoWidth: Math.round(rect.width),
      logoHeight: Math.round(rect.height),
      strokeWidthUserUnits: strokeWidth,
      approxStrokePx: Number(approxStrokePx.toFixed(2)),
      headerSolid: header.getAttribute("data-header-solid"),
    };
  });
}

async function readHeroBottomGap(page) {
  return page.evaluate(() => {
    const hero = document.getElementById("hero");
    const actions = hero?.querySelector(".hero-copy-actions");
    if (!hero || !actions) return null;
    const heroRect = hero.getBoundingClientRect();
    const actionsRect = actions.getBoundingClientRect();
    return Math.round(heroRect.bottom - actionsRect.bottom);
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

    const heroMetrics = await readHeroMetrics(page);
    const bottomGapPx =
      width <= 1023 ? await readHeroBottomGap(page) : null;
    if (!heroMetrics) throw new Error(`Hero metrics missing at ${width}px`);
    if (heroMetrics.heroHasLogo) {
      throw new Error(`Hero should not include gold line logo at ${width}px`);
    }
    const hasHeroEyebrow = await page.evaluate(() =>
      /ristorante\s+pizzeria/i.test(
        document.getElementById("hero")?.textContent ?? "",
      ),
    );
    if (hasHeroEyebrow) {
      throw new Error(`Hero eyebrow should be removed at ${width}px`);
    }
    if (width <= 1024 && !heroMetrics.afterMatchesHero) {
      throw new Error(`::after height mismatch at ${width}px`);
    }
    if (width <= 430 && Math.abs(heroMetrics.heroHeight - heroMetrics.viewportHeight) > 4) {
      throw new Error(`Mobile hero should be full viewport at ${width}px`);
    }

    await page.locator("#hero").screenshot({
      path: path.join(OUT_DIR, `hero-${width}.png`),
    });

    const headerTop = await readHeaderLogoMetrics(page);
    if (headerTop.strokeWidthUserUnits > 14) {
      throw new Error(
        `Header logo strokes too heavy at ${width}px: ${headerTop.strokeWidthUserUnits}`,
      );
    }
    if (headerTop.strokeWidthUserUnits < 8) {
      throw new Error(
        `Header logo strokes too faint at ${width}px: ${headerTop.strokeWidthUserUnits}`,
      );
    }
    if (width <= 1023 && width !== 1440 && (bottomGapPx == null || bottomGapPx > 220)) {
      throw new Error(
        `Hero bottom gap too large at ${width}px: ${bottomGapPx}px`,
      );
    }
    await page.locator("header").screenshot({
      path: path.join(OUT_DIR, `header-${width}-top.png`),
    });

    await page.evaluate(() => window.scrollTo({ top: 120, behavior: "instant" }));
    await page.waitForTimeout(350);
    const headerScrolled = await readHeaderLogoMetrics(page);
    if (headerScrolled?.headerSolid !== "true") {
      throw new Error(`Expected solid header after scroll at ${width}px`);
    }
    await page.locator("header").screenshot({
      path: path.join(OUT_DIR, `header-${width}-scrolled.png`),
    });

    console.log(
      JSON.stringify({ width, hero: heroMetrics, bottomGapPx, headerTop, headerScrolled }),
    );
    await page.close();
  }

  await browser.close();
  console.log(`Saved hero + header screenshots to ${OUT_DIR}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});