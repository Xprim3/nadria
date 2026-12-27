import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:3000";
const OUT_DIR = process.env.OUT_DIR ?? "/opt/cursor/artifacts/homepage-restyle";
const WIDTHS = [390, 768, 1440];

async function dismissPromo(page) {
  const close = page.getByRole("button", { name: /schließen|close/i });
  if (await close.count()) {
    await close.first().click({ timeout: 3000 }).catch(() => {});
    await page.waitForTimeout(400);
  }
}

async function scrollToAbout(page) {
  await page.evaluate(() => {
    const target = document.getElementById("about");
    if (!target) return;
    const header = document.querySelector("header");
    const offset = (header?.getBoundingClientRect().height ?? 72) + 16;
    const top = target.getBoundingClientRect().top + window.scrollY - offset;
    window.scrollTo({ top: Math.max(0, top), behavior: "instant" });
  });
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const browser = await chromium.launch();

  for (const width of WIDTHS) {
    const height = width === 390 ? 844 : 900;
    const page = await browser.newPage({ viewport: { width, height } });
    await page.goto(`${BASE}/homepage-lab`, { waitUntil: "load", timeout: 120000 });
    await dismissPromo(page);
    await scrollToAbout(page);
    await page.waitForTimeout(800);
    await page.locator("#about").screenshot({
      path: path.join(OUT_DIR, `section-about-${width}.png`),
    });
    await page.close();
  }

  await browser.close();
  console.log(`Saved About screenshots to ${OUT_DIR}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});