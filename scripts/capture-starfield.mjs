import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:3000";
const OUT_DIR = process.env.OUT_DIR ?? "/opt/cursor/artifacts/homepage-restyle";
const WIDTHS = [390, 768, 1440];

async function waitForStars(page) {
  await page.locator("canvas.public-ambient-canvas").waitFor({
    state: "attached",
    timeout: 30000,
  });
  await page.waitForTimeout(1500);
}

async function sampleCanvasAlpha(page) {
  return page.evaluate(() => {
    const canvas = document.querySelector("canvas.public-ambient-canvas");
    if (!(canvas instanceof HTMLCanvasElement)) return null;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    const w = canvas.width;
    const h = canvas.height;
    if (w === 0 || h === 0) return null;
    const points = [
      [Math.floor(w * 0.25), Math.floor(h * 0.2)],
      [Math.floor(w * 0.7), Math.floor(h * 0.55)],
      [Math.floor(w * 0.4), Math.floor(h * 0.8)],
    ];
  return points.map(([x, y]) => ctx.getImageData(x, y, 1, 1).data[3]);
  });
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const browser = await chromium.launch();

  for (const width of WIDTHS) {
    const height = width === 390 ? 844 : 900;
    const page = await browser.newPage({ viewport: { width, height } });
    await page.goto(`${BASE}/homepage-lab`, { waitUntil: "load", timeout: 120000 });
    await waitForStars(page);

    const a1 = await sampleCanvasAlpha(page);
    await page.waitForTimeout(700);
    const a2 = await sampleCanvasAlpha(page);
    const twinkle =
      a1 && a2 ? a1.some((v, i) => v !== a2[i]) : false;
    console.log(`starfield twinkle check ${width}px:`, twinkle ? "animated" : "static/sampled");

    await page.screenshot({
      path: path.join(OUT_DIR, `homepage-full-${width}.png`),
      fullPage: true,
    });
    await page.close();
  }

  const imprintPage = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await imprintPage.goto(`${BASE}/imprint`, { waitUntil: "load", timeout: 60000 });
  await waitForStars(imprintPage);
  await imprintPage.screenshot({
    path: path.join(OUT_DIR, "imprint-1440.png"),
    fullPage: true,
  });
  await imprintPage.close();

  await browser.close();
  console.log(`Saved starfield captures to ${OUT_DIR}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});