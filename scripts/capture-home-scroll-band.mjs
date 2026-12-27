import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:3000";
const OUT_DIR = process.env.OUT_DIR ?? "/opt/cursor/artifacts/homepage-restyle";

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
    const shadow = band?.querySelector("[data-scroll-shadow]");
    if (!band || !bg || !shadow) return null;
    const bandRect = band.getBoundingClientRect();
    const matrix = new DOMMatrixReadOnly(getComputedStyle(bg).transform);
    const shadowMatrix = new DOMMatrixReadOnly(getComputedStyle(shadow).transform);
    return {
      bandHeight: bandRect.height,
      parallaxAttr: bg.getAttribute("data-parallax-y"),
      bgTranslateY: matrix.m42,
      shadowProgress: band.getAttribute("data-shadow-progress"),
      shadowTranslateY: shadowMatrix.m42,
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
  await page.waitForTimeout(400);
}

async function captureWidth(page, width, height) {
  const section = page.locator("#home-scroll-band");
  await section.waitFor({ state: "attached", timeout: 60000 });

  if (width === 1440) {
    const metrics = await readBandMetrics(page);
    if (!metrics) throw new Error("Band metrics missing at 1440");
    if (Math.abs(metrics.bandHeight - 670) > 3) {
      throw new Error(`Expected band height 670px at 1440, got ${metrics.bandHeight}`);
    }
    if (Math.abs(metrics.bgTranslateY) > 0.5) {
      throw new Error(`Expected fixed photo, bg translateY=${metrics.bgTranslateY}`);
    }
  }

  const positions = width === 1440 ? [0.22, 0.78] : [0.25, 0.72];
  const shadowSamples = [];

  for (const progress of positions) {
    await scrollBandProgress(page, progress);
    const sample = await readBandMetrics(page);
    if (!sample) throw new Error(`Metrics missing at progress ${progress}`);
    shadowSamples.push({
      progress,
      shadowProgress: Number(sample.shadowProgress),
      shadowTranslateY: sample.shadowTranslateY,
    });
    const label = Math.round(progress * 100);
    await section.screenshot({
      path: path.join(OUT_DIR, `section-scroll-band-${width}-scroll-${label}.png`),
    });
  }

  const spread =
    Math.max(...shadowSamples.map((s) => s.shadowProgress)) -
    Math.min(...shadowSamples.map((s) => s.shadowProgress));
  if (spread < 0.12) {
    throw new Error(`Expected shadow progress change, got ${JSON.stringify(shadowSamples)}`);
  }

  console.log(
    `Band OK at ${width}: shadow progress spread ${spread.toFixed(3)}, bg fixed`,
  );
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const browser = await chromium.launch();

  for (const width of [390, 1440]) {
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
    await captureWidth(page, width, height);
    await page.close();
  }

  await browser.close();
  console.log(`Saved scroll-band screenshots to ${OUT_DIR}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});