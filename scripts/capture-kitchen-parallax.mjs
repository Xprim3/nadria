import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:3055";
const OUT_DIR = process.env.OUT_DIR ?? "/opt/cursor/artifacts/kitchen-parallax";
const WIDTHS = [390, 768, 1440];

const HOMEPAGE_LAB_PROMO_DISMISS_SIGNATURE =
  "live-christmas|live-menu|live-pizza";

async function scrollKitchenProgress(page, progress) {
  await page.evaluate((p) => {
    const section = document.getElementById("kitchen-parallax");
    if (!section) return;
    const header = document.querySelector("header");
    const offset = (header?.getBoundingClientRect().height ?? 72) + 8;
    const top = section.getBoundingClientRect().top + window.scrollY;
    const vh = window.innerHeight;
    const sh = section.offsetHeight;
    const target = top - offset - vh * 0.5 + sh * p;
    window.scrollTo({ top: Math.max(0, target), behavior: "instant" });
  }, progress);
}

async function readMetrics(page) {
  return page.evaluate(() => {
    const section = document.getElementById("kitchen-parallax");
    const bg = section?.querySelector("[data-kitchen-parallax-bg]");
    const style = bg ? getComputedStyle(bg) : null;
    const matrix = bg ? new DOMMatrixReadOnly(style.transform) : null;
    return {
      scrollY: window.scrollY,
      fixedBg: bg?.getAttribute("data-fixed-bg"),
      bgAttachment: style?.backgroundAttachment ?? null,
      bgTranslateY: matrix?.m42 ?? 0,
      contentOpacity: section
        ? getComputedStyle(section.querySelector("[id=kitchen-parallax-title]")?.parentElement?.parentElement ?? section).opacity
        : null,
    };
  });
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
    await page.waitForTimeout(1400);
    await page.locator("#kitchen-parallax").waitFor({ state: "visible", timeout: 60000 });

    for (const [label, progress] of [
      ["enter", 0.12],
      ["center", 0.5],
      ["exit", 0.92],
    ]) {
      await scrollKitchenProgress(page, progress);
      await page.waitForTimeout(width >= 1024 ? 550 : 420);
      const metrics = await readMetrics(page);
      await page.screenshot({
        path: path.join(OUT_DIR, `kitchen-parallax-${width}-${label}.png`),
        fullPage: false,
      });
      console.log(JSON.stringify({ width, label, metrics }));
    }

    await page.close();
  }

  const reducedPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await reducedPage.emulateMedia({ reducedMotion: "reduce" });
  await reducedPage.addInitScript((signature) => {
    localStorage.setItem(
      "adriade-promo-modal-dismiss",
      JSON.stringify({ at: Date.now(), signature, path: signature }),
    );
  }, HOMEPAGE_LAB_PROMO_DISMISS_SIGNATURE);
  await reducedPage.goto(`${BASE}/homepage-lab`, { waitUntil: "load", timeout: 120000 });
  await reducedPage.waitForTimeout(1000);
  await scrollKitchenProgress(reducedPage, 0.5);
  await reducedPage.waitForTimeout(300);
  await reducedPage.screenshot({
    path: path.join(OUT_DIR, "kitchen-parallax-390-reduced-motion.png"),
    fullPage: false,
  });
  await reducedPage.close();

  await browser.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});