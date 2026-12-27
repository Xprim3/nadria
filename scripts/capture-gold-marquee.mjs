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

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const browser = await chromium.launch();

  for (const width of WIDTHS) {
    const height = width === 390 ? 844 : 900;
    const page = await browser.newPage({ viewport: { width, height } });
    await page.goto(`${BASE}/homepage-lab`, { waitUntil: "load", timeout: 120000 });
    await dismissPromo(page);

    const band = page.locator("#gold-marquee");
    await band.scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);

    const box = await band.boundingBox();
    if (!box) throw new Error(`#gold-marquee not found at width ${width}`);

    const clipHeight = Math.min(box.height + 48, height - Math.max(0, box.y - 24));
    await page.screenshot({
      path: path.join(OUT_DIR, `section-gold-marquee-close-${width}.png`),
      clip: {
        x: 0,
        y: Math.max(0, box.y - 24),
        width,
        height: clipHeight,
      },
    });

    const orderCheck = await page.evaluate(() => {
      const tellerEl = document.getElementById("teller");
      const scrollBand = tellerEl?.nextElementSibling;
      return (
        scrollBand?.id === "home-scroll-band" &&
        scrollBand.nextElementSibling?.id === "gold-marquee"
      );
    });
    if (!orderCheck) {
      throw new Error(
        `Expected #home-scroll-band then #gold-marquee after #teller at ${width}px`,
      );
    }

    await page.close();
  }

  await browser.close();
  console.log(`Saved gold marquee close-ups to ${OUT_DIR}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});