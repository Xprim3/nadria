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
  }
}

async function readReservationLayout(page) {
  return page.evaluate(() => {
    const section = document.getElementById("reservations");
    if (!section) return null;
    const grid = section.querySelector(".grid");
    if (!grid) return null;
    const cols = [...grid.children];
    if (cols.length < 2) return null;
    const title = section.querySelector("#reservations-title");
    const img = section.querySelector("img");
    const col0 = cols[0].getBoundingClientRect();
    const col1 = cols[1].getBoundingClientRect();
    const titleRect = title?.getBoundingClientRect();
    const imgRect = img?.getBoundingClientRect();
    return {
      textBeforeImageOnDesktop:
        window.matchMedia("(min-width: 1024px)").matches && titleRect && imgRect
          ? titleRect.left < imgRect.left
          : null,
      stackedTextTopOnMobile:
        !window.matchMedia("(min-width: 1024px)").matches && titleRect && imgRect
          ? titleRect.top <= imgRect.top
          : null,
      col0Left: Math.round(col0.left),
      col1Left: Math.round(col1.left),
    };
  });
}

async function capture(width, height) {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width, height } });
  await page.addInitScript((signature) => {
    localStorage.setItem(
      "adriade-promo-modal-dismiss",
      JSON.stringify({ at: Date.now(), signature, path: signature }),
    );
  }, HOMEPAGE_LAB_PROMO_DISMISS_SIGNATURE);
  await page.goto(`${BASE}/homepage-lab`, { waitUntil: "networkidle", timeout: 120000 });
  await dismissPromo(page);
  await page.locator("#reservations").scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  const layout = await readReservationLayout(page);
  if (!layout) throw new Error(`Reservation layout missing at ${width}px`);
  if (width >= 1024 && layout.textBeforeImageOnDesktop !== true) {
    throw new Error(`Expected text left of image at ${width}px`);
  }
  if (width < 1024 && layout.stackedTextTopOnMobile !== true) {
    throw new Error(`Expected text above image on mobile at ${width}px`);
  }
  await page.locator("#reservations").screenshot({
    path: path.join(OUT_DIR, `reservation-section-${width}.png`),
  });
  console.log(JSON.stringify({ width, layout }));
  await browser.close();
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  for (const { width, height } of [
    { width: 390, height: 844 },
    { width: 1440, height: 900 },
  ]) {
    await capture(width, height);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});