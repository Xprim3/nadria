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

async function bgAttachment(page) {
  return page.evaluate(() => {
    const root = document.getElementById("home-scroll-band");
    const bg = root?.querySelector("[data-scroll-bg]");
    return bg ? getComputedStyle(bg).backgroundAttachment : null;
  });
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const browser = await chromium.launch();

  for (const width of WIDTHS) {
    const height = width === 390 ? 844 : 900;
    const page = await browser.newPage({ viewport: { width, height } });
    await page.goto(`${BASE}/homepage-lab`, { waitUntil: "networkidle", timeout: 120000 });
    await dismissPromo(page);

    const section = page.locator("#home-scroll-band");
    await section.waitFor({ state: "attached", timeout: 60000 });
    await section.scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);

    await section.screenshot({
      path: path.join(OUT_DIR, `section-scroll-band-${width}.png`),
    });

    const attachment = await bgAttachment(page);
    const expected = width > 820 ? "fixed" : "scroll";
    if (attachment !== expected) {
      throw new Error(
        `background-attachment at ${width}px: expected ${expected}, got ${attachment}`,
      );
    }

    if (width === 1440) {
      const bandTopBefore = await section.evaluate((el) => el.getBoundingClientRect().top);
      await page.mouse.wheel(0, 220);
      await page.waitForTimeout(400);
      const bandTopAfter = await section.evaluate((el) => el.getBoundingClientRect().top);
      if (bandTopAfter >= bandTopBefore) {
        throw new Error("Expected scroll band to move upward while scrolling");
      }
      await section.screenshot({
        path: path.join(OUT_DIR, `section-scroll-band-1440-mid-scroll.png`),
      });
    }

    await page.close();
  }

  await browser.close();
  console.log(`Saved scroll-band screenshots to ${OUT_DIR}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});