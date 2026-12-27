import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:3000";
const OUT_DIR = process.env.OUT_DIR ?? "/opt/cursor/artifacts/homepage-restyle";
const WIDTHS = [390, 768, 1440];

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

async function waitForStars(page) {
  await page.locator("canvas.public-ambient-canvas").waitFor({
    state: "attached",
    timeout: 30000,
  });
  await page.waitForTimeout(1200);
}

async function maxCanvasAlpha(page) {
  return page.evaluate(() => {
    const canvas = document.querySelector("canvas.public-ambient-canvas");
    if (!(canvas instanceof HTMLCanvasElement)) return null;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    const w = canvas.width;
    const h = canvas.height;
    if (w === 0 || h === 0) return null;
    let max = 0;
    const step = Math.max(2, Math.floor(Math.min(w, h) / 120));
    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        max = Math.max(max, ctx.getImageData(x, y, 1, 1).data[3]);
      }
    }
    return max;
  });
}

async function patternTileVisible(page) {
  return page.evaluate(() => {
    const el = document.querySelector(".public-ambient-pattern");
    if (!el) return false;
    const style = window.getComputedStyle(el);
    return style.display !== "none" && style.opacity !== "0";
  });
}

async function captureAboutBg(page, width, suffix) {
  await page.evaluate(() => {
    const about = document.getElementById("about");
    if (!about) return;
    const header = document.querySelector("header");
    const offset = (header?.getBoundingClientRect().height ?? 72) + 8;
    window.scrollTo({
      top: about.getBoundingClientRect().top + window.scrollY - offset,
      behavior: "instant",
    });
  });
  await page.waitForTimeout(600);
  const about = page.locator("#about");
  await about.screenshot({
    path: path.join(OUT_DIR, `starfield-about-${width}${suffix}.png`),
  });
}

async function parallaxSample(page) {
  return page.evaluate(() => {
    const canvas = document.querySelector("canvas.public-ambient-canvas");
    if (!(canvas instanceof HTMLCanvasElement)) return null;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    const w = canvas.width;
    const h = canvas.height;
    const samples = [];
    for (let y = 0; y < h; y += Math.floor(h / 8)) {
      for (let x = 0; x < w; x += Math.floor(w / 8)) {
        const a = ctx.getImageData(x, y, 1, 1).data[3];
        if (a > 12) samples.push(`${x},${y}:${a}`);
      }
    }
    return samples.sort().join("|");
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
    await waitForStars(page);

    const tiled = await patternTileVisible(page);
    if (tiled) {
      throw new Error(`Ornamental star tile still visible at ${width}px`);
    }

    const a1 = await maxCanvasAlpha(page);
    await page.waitForTimeout(900);
    const a2 = await maxCanvasAlpha(page);
    const twinkle = a1 !== null && a2 !== null && a1 !== a2;
    const brightEnough = (a1 ?? 0) > 35;
    console.log(
      `starfield ${width}px: twinkle=${twinkle ? "yes" : "no"} visible=${brightEnough ? "yes" : "no"}`,
    );
    if (!brightEnough) {
      throw new Error(`Star dots too faint at ${width}px`);
    }

    await page.screenshot({
      path: path.join(OUT_DIR, `starfield-home-top-${width}.png`),
      fullPage: false,
    });

    await page.evaluate(() => window.scrollTo({ top: 2400, behavior: "instant" }));
    await page.waitForTimeout(500);
    await page.screenshot({
      path: path.join(OUT_DIR, `starfield-home-mid-${width}.png`),
      fullPage: false,
    });

    await captureAboutBg(page, width, "");

    await page.mouse.move(width * 0.15, height * 0.25);
    await page.waitForTimeout(500);
    const sampleLeft = await parallaxSample(page);
    await captureAboutBg(page, width, "-mouse-left");

    await page.mouse.move(width * 0.85, height * 0.72);
    await page.waitForTimeout(900);
    const sampleRight = await parallaxSample(page);
    await captureAboutBg(page, width, "-mouse-right");

    if (sampleLeft && sampleRight && sampleLeft === sampleRight) {
      throw new Error(`Parallax samples identical at ${width}px (mouse left vs right)`);
    }

    await page.close();
  }

  const imprintPage = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await imprintPage.goto(`${BASE}/privacy`, { waitUntil: "load", timeout: 60000 });
  await waitForStars(imprintPage);
  await imprintPage.screenshot({
    path: path.join(OUT_DIR, "starfield-privacy-1440.png"),
    fullPage: false,
  });
  await imprintPage.close();

  await browser.close();
  console.log(`Saved starfield captures to ${OUT_DIR}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});