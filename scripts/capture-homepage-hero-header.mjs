import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:3000";
const OUT_DIR = process.env.OUT_DIR ?? "/opt/cursor/artifacts/homepage-hero-logo";

const HOMEPAGE_LAB_PROMO_DISMISS_SIGNATURE =
  "live-christmas|live-menu|live-pizza";

const VIEWPORTS = [
  { width: 390, height: 844 },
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
    if (!hero) return null;
    const heroRect = hero.getBoundingClientRect();
    const logo = hero.querySelector(".hero-center-gold-logo");
    const title = document.getElementById("hero-title");
    const header = document.querySelector("header");
    const actions = hero.querySelector(".hero-copy-actions");
    if (!logo || !title || !header || !actions) {
      return {
        heroHeight: heroRect.height,
        viewportHeight: window.innerHeight,
        heroHasLogo: logo != null,
        missing: {
          logo: !logo,
          title: !title,
          header: !header,
          actions: !actions,
        },
      };
    }
    const logoRect = logo.getBoundingClientRect();
    const titleRect = title.getBoundingClientRect();
    const headerRect = header.getBoundingClientRect();
    const actionsRect = actions.getBoundingClientRect();
    return {
      heroHeight: heroRect.height,
      viewportHeight: window.innerHeight,
      heroHasLogo: true,
      logoWidth: Math.round(logoRect.width),
      logoHeight: Math.round(logoRect.height),
      logoCenterX: Math.round(logoRect.left + logoRect.width / 2),
      viewportCenterX: Math.round(window.innerWidth / 2),
      gapHeaderToLogo: Math.round(logoRect.top - headerRect.bottom),
      gapLogoToTitle: Math.round(titleRect.top - logoRect.bottom),
      gapActionsToHeroBottom: Math.round(heroRect.bottom - actionsRect.bottom),
      logoAboveTitle: logoRect.bottom <= titleRect.top + 1,
      logoClearOfHeader: logoRect.top >= headerRect.bottom - 1,
      logoClearOfActions: logoRect.bottom <= actionsRect.top + 1,
    };
  });
}

async function readHeaderMetrics(page) {
  return page.evaluate(() => {
    const header = document.querySelector("header");
    const headerLogo = document.querySelector(
      "header .site-header-logo-mark, header .hero-gold-line-logo-mask",
    );
    const nav = header?.querySelector('nav[aria-label="Hauptnavigation"]');
    const menuBtn = header?.querySelector(
      'button[aria-label="Menü öffnen"], button[aria-label="Menü schließen"]',
    );
    return {
      headerSolid: header?.getAttribute("data-header-solid") ?? null,
      headerHasLogo: headerLogo != null,
      hasDesktopNav: nav != null,
      hasMobileMenuButton: menuBtn != null,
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
    await page.goto(`${BASE}/homepage-lab`, {
      waitUntil: "networkidle",
      timeout: 120000,
    });
    await dismissPromo(page);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));

    const heroMetrics = await readHeroMetrics(page);
    const headerTop = await readHeaderMetrics(page);
    if (!heroMetrics?.heroHasLogo) {
      throw new Error(`Hero gold logo missing at ${width}px`);
    }
    if (headerTop.headerHasLogo) {
      throw new Error(`Header should not include gold logo at ${width}px`);
    }
    if (width >= 1024 && !headerTop.hasDesktopNav) {
      throw new Error(`Desktop nav missing at ${width}px`);
    }
    if (width < 1024 && !headerTop.hasMobileMenuButton) {
      throw new Error(`Mobile menu button missing at ${width}px`);
    }
    if (!heroMetrics.logoAboveTitle) {
      throw new Error(`Hero logo must sit above title at ${width}px`);
    }
    if (!heroMetrics.logoClearOfHeader) {
      throw new Error(`Hero logo collides with header at ${width}px`);
    }
    if (!heroMetrics.logoClearOfActions) {
      throw new Error(`Hero logo collides with CTAs at ${width}px`);
    }
    if (Math.abs(heroMetrics.logoCenterX - heroMetrics.viewportCenterX) > 8) {
      throw new Error(
        `Hero logo not centered at ${width}px: ${heroMetrics.logoCenterX} vs ${heroMetrics.viewportCenterX}`,
      );
    }
    if (width <= 430 && Math.abs(heroMetrics.heroHeight - heroMetrics.viewportHeight) > 4) {
      throw new Error(`Mobile hero should be full viewport at ${width}px`);
    }

    await page.locator("#hero").screenshot({
      path: path.join(OUT_DIR, `hero-${width}.png`),
    });
    await page.locator("header").screenshot({
      path: path.join(OUT_DIR, `header-${width}-top.png`),
    });

    await page.evaluate(() => window.scrollTo({ top: 120, behavior: "instant" }));
    await page.waitForTimeout(350);
    const headerScrolled = await readHeaderMetrics(page);
    if (headerScrolled.headerSolid !== "true") {
      throw new Error(`Expected solid header after scroll at ${width}px`);
    }
    if (headerScrolled.headerHasLogo) {
      throw new Error(`Header logo reappeared after scroll at ${width}px`);
    }
    await page.locator("header").screenshot({
      path: path.join(OUT_DIR, `header-${width}-scrolled.png`),
    });

    console.log(
      JSON.stringify({ width, hero: heroMetrics, headerTop, headerScrolled }),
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
