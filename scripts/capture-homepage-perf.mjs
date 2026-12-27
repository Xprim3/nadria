import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:3020";
const PAGE_PATH = process.env.PERF_PATH ?? "/homepage-lab";
const HOMEPAGE_LAB_PROMO_DISMISS_SIGNATURE =
  "live-christmas|live-menu|live-pizza";
const OUT_DIR = process.env.OUT_DIR ?? "/opt/cursor/artifacts/homepage-perf";

const VIEWPORTS = [
  { name: "mobile390", width: 390, height: 844 },
  { name: "desktop1440", width: 1440, height: 900 },
];

async function dismissPromo(page) {
  const dialog = page.getByRole("dialog");
  if (!(await dialog.count())) return;
  const close = page.getByRole("button", { name: /schließen|close/i });
  if (await close.count()) {
    await close.first().click({ timeout: 8000, force: true }).catch(() => {});
    await dialog.waitFor({ state: "hidden", timeout: 8000 }).catch(() => {});
  }
}

function sumTransferSize(entries) {
  let total = 0;
  for (const entry of entries) {
    const size =
      entry.transferSize ||
      entry.encodedBodySize ||
      entry.decodedBodySize ||
      0;
    total += size;
  }
  return total;
}

async function collectMetrics(page, htmlBytes) {
  return page.evaluate(async (htmlSize) => {
    const paint = performance.getEntriesByType("paint");
    const fcpEntry = paint.find((e) => e.name === "first-contentful-paint");
    const resources = performance.getEntriesByType("resource");

    const byHint = (regex) =>
      resources.filter((r) => regex.test(r.name)).map((r) => ({
        name: r.name,
        transferSize: r.transferSize || 0,
        encodedBodySize: r.encodedBodySize || 0,
      }));

    const heroVideo = byHint(/hero-kitchen.*\.mp4/i);
    const promoImages = byHint(/promo\/|promo_poster|_next\/image.*promo/i);
    const goldSvg = byHint(/adria-logo-gold-lines\.svg/i);
    const favicon = byHint(/favicon|apple-touch-icon|icons\/favicon/i);

    let longTaskMs = 0;
    await new Promise((resolve) => {
      let obs;
      try {
        obs = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            longTaskMs += entry.duration;
          }
        });
        obs.observe({ type: "longtask", buffered: true });
      } catch {
        resolve();
        return;
      }
      window.setTimeout(() => {
        obs.disconnect();
        resolve();
      }, 3000);
    });

    const totalTransfer = resources.reduce(
      (sum, r) => sum + (r.transferSize || r.encodedBodySize || 0),
      0,
    );

    const inlineSvgPathCount = document.querySelectorAll(
      "svg path[d*='M569.563']",
    ).length;

    return {
      fcpMs: fcpEntry ? Math.round(fcpEntry.startTime) : null,
      htmlDecodedBytes: htmlSize,
      totalTransferBytes: totalTransfer,
      heroVideo,
      promoImages,
      goldSvg,
      favicon,
      longTaskMs3s: Math.round(longTaskMs),
      inlineGoldPathNodes: inlineSvgPathCount,
    };
  }, htmlBytes);
}

async function measureViewport(browser, viewport) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
  });
  const page = await context.newPage();
  await page.addInitScript((signature) => {
    localStorage.setItem(
      "adriade-promo-modal-dismiss",
      JSON.stringify({ at: Date.now(), signature, path: signature }),
    );
  }, HOMEPAGE_LAB_PROMO_DISMISS_SIGNATURE);

  const htmlRes = await page.goto(`${BASE}${PAGE_PATH}`, {
    waitUntil: "load",
    timeout: 120000,
  });
  const htmlBody = (await htmlRes?.body()) ?? Buffer.alloc(0);
  const htmlBytes = htmlBody.byteLength;

  await page.waitForTimeout(2000);
  await dismissPromo(page);
  await page.waitForTimeout(2500);

  const metrics = await collectMetrics(page, htmlBytes);
  await context.close();
  return { viewport: viewport.name, width: viewport.width, ...metrics };
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const results = [];
  for (const vp of VIEWPORTS) {
    results.push(await measureViewport(browser, vp));
  }
  await browser.close();

  const outPath = path.join(OUT_DIR, "homepage-perf.json");
  await writeFile(outPath, `${JSON.stringify(results, null, 2)}\n`);
  console.log(JSON.stringify(results, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});