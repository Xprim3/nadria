import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:3000";
const OUT_DIR = process.env.OUT_DIR ?? "/opt/cursor/artifacts/homepage-restyle";
const WIDTHS = [390, 768, 1440];

const HOMEPAGE_LAB_PROMO_DISMISS_SIGNATURE =
  "live-christmas|live-menu|live-pizza";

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

async function readBandMetrics(page) {
  return page.evaluate(() => {
    const band = document.getElementById("home-scroll-band");
    const bg = band?.querySelector("[data-scroll-bg]");
    if (!band || !bg) return null;
    const bandRect = band.getBoundingClientRect();
    const matrix = new DOMMatrixReadOnly(getComputedStyle(bg).transform);
    return {
      bandHeight: bandRect.height,
      parallaxAttr: bg.getAttribute("data-parallax-y"),
      transformTy: matrix.m42,
    };
  });
}

async function scrollBandProgress(page, progress) {
  await page.evaluate((p) => {
    const band = document.getElementById("home-scroll-band");
    if (!band) return;
    const header = document.querySelector("header");
    const offset = (header?.getBoundingClientRect().height ?? 72) + 8;
    const bandTop = band.getBoundingClientRect().top + window.scrollY;
    const vh = window.innerHeight;
    const targetScroll = bandTop - offset - vh * (0.55 - p);
    window.scrollTo({ top: Math.max(0, targetScroll), behavior: "instant" });
  }, progress);
  await page.waitForTimeout(350);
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
    await dismissPromo(page);

    const section = page.locator("#home-scroll-band");
    await section.waitFor({ state: "attached", timeout: 60000 });

    if (width === 1440) {
      await scrollBandProgress(page, 0.35);
      const metrics = await readBandMetrics(page);
      if (!metrics) throw new Error("Band metrics missing at 1440");
      if (Math.abs(metrics.bandHeight - 670) > 3) {
        throw new Error(`Expected band height 670px at 1440, got ${metrics.bandHeight}`);
      }

      const parallaxSamples = [];
      for (const progress of [0.15, 0.5, 0.85]) {
        await scrollBandProgress(page, progress);
        const sample = await readBandMetrics(page);
        if (!sample) throw new Error("Parallax sample missing");
        parallaxSamples.push(Number(sample.parallaxAttr ?? sample.transformTy));
        await section.screenshot({
          path: path.join(OUT_DIR, `section-scroll-band-1440-parallax-${Math.round(progress * 100)}.png`),
        });
      }
      const spread = Math.max(...parallaxSamples) - Math.min(...parallaxSamples);
      if (spread < 24) {
        throw new Error(
          `Expected visible parallax shift, samples=${parallaxSamples.join(", ")} spread=${spread}`,
        );
      }
      console.log(`Parallax OK at 1440: ${parallaxSamples.join(" -> ")} (spread ${spread.toFixed(1)}px)`);
    } else {
      await section.scrollIntoViewIfNeeded();
      await page.waitForTimeout(400);
      const metrics = await readBandMetrics(page);
      if (metrics && width === 390 && metrics.bandHeight >= height * 0.92) {
        throw new Error(`Mobile band too tall: ${metrics.bandHeight}px vs viewport ${height}px`);
      }
      await section.screenshot({
        path: path.join(OUT_DIR, `section-scroll-band-${width}.png`),
      });
    }

    await page.close();
  }

  await browser.close();
  console.log(`Saved scroll-band screenshots to ${OUT_DIR}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});