import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:3010";
const OUT_DIR = process.env.OUT_DIR ?? "/opt/cursor/artifacts/homepage-restyle";
const WIDTHS = [390, 768, 1440];

const HOMEPAGE_LAB_PROMO_DISMISS_SIGNATURE =
  "live-christmas|live-menu|live-pizza";

/** @type {{ id: string; file: string }[]} */
const SECTIONS = [
  { id: "top", file: "hero" },
  { id: "about", file: "section-about" },
  { id: "teller", file: "section-teller" },
  { id: "lieferung", file: "section-delivery" },
  { id: "reservations", file: "section-reservations" },
  { id: "reviews", file: "section-reviews" },
  { id: "contact", file: "map" },
  { id: "footer", file: "footer" },
];

async function scrollToSection(page, id) {
  await page.evaluate((sectionId) => {
    const target =
      sectionId === "top"
        ? document.getElementById("top") ?? document.body
        : document.getElementById(sectionId);
    if (!target) return;
    const header = document.querySelector("header");
    const offset = (header?.getBoundingClientRect().height ?? 72) + (sectionId === "contact" ? 28 : 16);
    const top =
      target.getBoundingClientRect().top + window.scrollY - (sectionId === "top" ? 0 : offset);
    window.scrollTo({ top: Math.max(0, top), behavior: "instant" });
  }, id);
}

async function waitForImagesIn(page, selector) {
  await page
    .waitForFunction(
      (sel) => {
        const root = sel === "#top" ? document.body : document.querySelector(sel);
        if (!root) return true;
        const imgs = [...root.querySelectorAll("img")];
        if (imgs.length === 0) return true;
        return imgs.every((img) => img.complete);
      },
      selector === "top" ? "#top" : `#${selector}`,
      { timeout: 12000 },
    )
    .catch(() => {});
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
    await page.goto(`${BASE}/homepage-lab`, { waitUntil: "load", timeout: 120000 });
    await page.waitForTimeout(1500);

    for (const { id, file } of SECTIONS) {
      const selector = id === "top" ? "#top" : `#${id}`;
      const locator = page.locator(selector);
      if ((await locator.count()) === 0) continue;
      await scrollToSection(page, id);
      await waitForImagesIn(page, id);
      if (id === "contact") {
        await page.waitForSelector("#contact iframe", { timeout: 15000 }).catch(() => {});
        await page.waitForTimeout(800);
      }
      await locator.screenshot({ path: path.join(OUT_DIR, `${file}-${width}.png`) });
    }
    await page.close();
  }

  await browser.close();
  console.log(`Saved screenshots to ${OUT_DIR}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});