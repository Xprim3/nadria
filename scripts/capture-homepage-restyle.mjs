import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:3000";
const OUT_DIR = process.env.OUT_DIR ?? "/opt/cursor/artifacts/homepage-restyle";
const WIDTHS = [390, 768, 1440];

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const browser = await chromium.launch();
  const context = await browser.newContext({ reducedMotion: "reduce" });

  for (const width of WIDTHS) {
    const page = await context.newPage();
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    await page.goto(`${BASE}/homepage-lab`, { waitUntil: "networkidle" });
    await page.waitForTimeout(1200);

    await page.screenshot({
      path: path.join(OUT_DIR, `hero-${width}.png`),
      clip: { x: 0, y: 0, width, height: Math.min(720, width === 390 ? 844 : 900) },
    });

    await page.screenshot({
      path: path.join(OUT_DIR, `full-${width}.png`),
      fullPage: true,
    });

    for (const id of ["teller", "kategorien", "klassiker", "wege"]) {
      const el = page.locator(`#${id}`);
      if (await el.count()) {
        await el.scrollIntoViewIfNeeded();
        await page.waitForTimeout(400);
        await el.screenshot({
          path: path.join(OUT_DIR, `section-${id}-${width}.png`),
        });
      }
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