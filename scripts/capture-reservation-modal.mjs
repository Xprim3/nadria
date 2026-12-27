import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:3000";
const OUT_DIR = process.env.OUT_DIR ?? "/opt/cursor/artifacts/homepage-restyle";
const WIDTHS = [390, 768, 1440];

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

async function assertModalViewportFill(page, label) {
  const dialog = page.locator("body > .public-viewport-overlay [role='dialog']");
  await dialog.waitFor({ state: "visible", timeout: 15000 });
  const metrics = await page.evaluate(() => {
    const el = document.querySelector("body > .public-viewport-overlay");
    if (!el) return null;
    const style = getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    const dialog = el.querySelector("[role='dialog']");
    const dialogRect = dialog?.getBoundingClientRect();
    return {
      position: style.position,
      scrollY: window.scrollY,
      overlayTop: rect.top,
      overlayHeight: rect.height,
      overlayWidth: rect.width,
      viewportHeight: window.innerHeight,
      viewportWidth: window.innerWidth,
      dialogTop: dialogRect?.top ?? null,
      dialogLeft: dialogRect?.left ?? null,
      dialogHeight: dialogRect?.height ?? null,
      dialogWidth: dialogRect?.width ?? null,
    };
  });
  if (!metrics) throw new Error(`${label}: overlay missing`);
  if (metrics.position !== "fixed") {
    throw new Error(`${label}: expected position fixed, got ${metrics.position}`);
  }
  if (Math.abs(metrics.overlayTop) > 2) {
    throw new Error(
      `${label}: overlay top ${metrics.overlayTop} with scrollY ${metrics.scrollY}`,
    );
  }
  if (Math.abs(metrics.overlayHeight - metrics.viewportHeight) > 4) {
    throw new Error(`${label}: overlay height ${metrics.overlayHeight} vs viewport ${metrics.viewportHeight}`);
  }
  if (metrics.dialogTop == null || metrics.dialogHeight == null || metrics.dialogWidth == null) {
    throw new Error(`${label}: dialog panel not found`);
  }
  if (Math.abs(metrics.dialogTop) > 2 || Math.abs(metrics.dialogLeft ?? 0) > 2) {
    throw new Error(
      `${label}: dialog not flush to viewport (top ${metrics.dialogTop}, left ${metrics.dialogLeft})`,
    );
  }
  if (Math.abs(metrics.dialogHeight - metrics.viewportHeight) > 4) {
    throw new Error(
      `${label}: dialog height ${metrics.dialogHeight} vs viewport ${metrics.viewportHeight}`,
    );
  }
  if (Math.abs(metrics.dialogWidth - metrics.viewportWidth) > 4) {
    throw new Error(
      `${label}: dialog width ${metrics.dialogWidth} vs viewport ${metrics.viewportWidth}`,
    );
  }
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
    await page.goto(`${BASE}/homepage-lab`, { waitUntil: "networkidle", timeout: 120000 });
    await dismissPromo(page);

    await page.locator("#reservations").scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    await page.locator("#reservations button").filter({ hasText: "Tisch reservieren" }).click();
    await assertModalViewportFill(page, `promo-section@${width}`);
    await page.screenshot({
      path: path.join(OUT_DIR, `modal-reservation-promo-${width}.png`),
      fullPage: false,
    });
    await page.keyboard.press("Escape");
    await page.waitForTimeout(400);

    await page.locator("#hero").scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    const heroReserve = page
      .locator("#hero button:visible")
      .filter({ hasText: "Tisch reservieren" });
    await heroReserve.first().click({ timeout: 15000 });
    await assertModalViewportFill(page, `hero@${width}`);
    await page.screenshot({
      path: path.join(OUT_DIR, `modal-reservation-hero-${width}.png`),
      fullPage: false,
    });

    await page.close();
  }

  await browser.close();
  console.log(`Reservation modal viewport checks OK; screenshots in ${OUT_DIR}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});