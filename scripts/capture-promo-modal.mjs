import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:3035";
const OUT_DIR = process.env.OUT_DIR ?? "/opt/cursor/artifacts/promo-modal";
const WIDTHS = [390, 768, 1440];

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const browser = await chromium.launch();

  for (const width of WIDTHS) {
    const height = width === 390 ? 844 : 900;
    const page = await browser.newPage({ viewport: { width, height } });
    await page.addInitScript(() => {
      localStorage.removeItem("adriade-promo-modal-dismiss");
    });
    await page.goto(`${BASE}/homepage-lab`, { waitUntil: "load", timeout: 120000 });
    await page.waitForSelector('[role="dialog"]', { timeout: 20000 });
    await page.waitForTimeout(OPEN_WAIT_MS());
    await page.screenshot({
      path: path.join(OUT_DIR, `promo-open-${width}.png`),
    });
    await page.keyboard.press("Escape");
    await page.waitForTimeout(500);
    const overflow = await page.evaluate(() => document.body.style.overflow);
    await page.screenshot({
      path: path.join(OUT_DIR, `promo-closed-${width}.png`),
    });
    console.log(JSON.stringify({ width, overflowAfterClose: overflow }));
    await page.close();
  }

  await browser.close();
}

function OPEN_WAIT_MS() {
  return 900;
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});