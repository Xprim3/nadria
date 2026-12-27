import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:3020";
const OUT_DIR = process.env.OUT_DIR ?? "/opt/cursor/artifacts/dish-carousel";
const WIDTHS = [390, 768, 1440];

async function scrollToTeller(page) {
  await page.locator("#teller").scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
}

async function readCenterTitle(page) {
  return page.evaluate(() => {
    const root = document.querySelector(
      "#teller [aria-label='Teller-Karussell']",
    );
    if (!root) return null;
    const center = root.scrollLeft + root.clientWidth / 2;
    const slides = [...root.querySelectorAll("[data-dish-slide]")];
    let best = null;
    let bestDist = Number.POSITIVE_INFINITY;
    let centerIdx = 0;
    for (const slide of slides) {
      const slideCenter = slide.offsetLeft + slide.offsetWidth / 2;
      const dist = Math.abs(slideCenter - center);
      if (dist < bestDist) {
        bestDist = dist;
        centerIdx = slides.indexOf(slide);
        best = slide.querySelector("h3")?.textContent?.trim() ?? null;
      }
    }
    return {
      title: best,
      scrollLeft: root.scrollLeft,
      slideCount: slides.length,
      hasLeftNeighbor: centerIdx > 0,
    };
  });
}

async function clickLeftNeighborPhoto(page) {
  return page.evaluate(() => {
    const root = document.querySelector(
      "#teller [aria-label='Teller-Karussell']",
    );
    if (!root) return false;
    const center = root.scrollLeft + root.clientWidth / 2;
    const slides = [...root.querySelectorAll("[data-dish-slide]")];
    let centerIdx = 0;
    let bestDist = Number.POSITIVE_INFINITY;
    slides.forEach((slide, index) => {
      const sc = slide.offsetLeft + slide.offsetWidth / 2;
      const dist = Math.abs(sc - center);
      if (dist < bestDist) {
        bestDist = dist;
        centerIdx = index;
      }
    });
    const btn = slides[centerIdx - 1]?.querySelector("[data-dish-photo-btn]");
    if (!(btn instanceof HTMLElement)) return false;
    btn.click();
    return true;
  });
}

async function clickPhoto(page) {
  await page.evaluate(() => {
    const root = document.querySelector(
      "#teller [aria-label='Teller-Karussell']",
    );
    if (!root) return;
    const center = root.scrollLeft + root.clientWidth / 2;
    const slides = [...root.querySelectorAll("[data-dish-slide]")];
    let centerIdx = 0;
    let bestDist = Number.POSITIVE_INFINITY;
    slides.forEach((slide, index) => {
      const sc = slide.offsetLeft + slide.offsetWidth / 2;
      const dist = Math.abs(sc - center);
      if (dist < bestDist) {
        bestDist = dist;
        centerIdx = index;
      }
    });
    const btn = slides[centerIdx]?.querySelector("[data-dish-photo-btn]");
    btn?.click();
  });
  await page.waitForTimeout(600);
}

async function shortDrag(page, dx) {
  const track = page.locator("#teller [aria-roledescription='Karussell']").first();
  const box = await track.boundingBox();
  if (!box) throw new Error("no track box");
  const y = box.y + box.height / 2;
  const startX = box.x + box.width * 0.55;
  await page.mouse.move(startX, y);
  await page.mouse.down();
  await page.mouse.move(startX - dx, y, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(700);
}

async function dismissPromo(page) {
  await page.keyboard.press("Escape");
  await page.waitForTimeout(400);
}

async function snapToFirstDish(page) {
  await page.locator("#teller [role='tab']").first().click();
  await page.waitForTimeout(600);
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const browser = await chromium.launch();
  const report = [];

  for (const width of WIDTHS) {
    const height = width === 390 ? 844 : 900;
    const page = await browser.newPage({ viewport: { width, height } });
    await page.goto(`${BASE}/homepage-lab`, { waitUntil: "load", timeout: 120000 });
    await page.waitForTimeout(1500);
    await dismissPromo(page);
    await scrollToTeller(page);
    await page.waitForSelector("#teller [data-dish-photo-btn]", {
      timeout: 20000,
    });

    const start = await readCenterTitle(page);
    await snapToFirstDish(page);
    const atFirst = await readCenterTitle(page);
    await clickLeftNeighborPhoto(page);
    await page.waitForTimeout(700);
    const afterLeftClick = await readCenterTitle(page);
    const before = await readCenterTitle(page);
    await clickPhoto(page);
    const afterClick1 = await readCenterTitle(page);
    await shortDrag(page, 60);
    const afterDrag = await readCenterTitle(page);

    await page.screenshot({
      path: path.join(OUT_DIR, `teller-${width}.png`),
      fullPage: false,
    });

    report.push({
      width,
      start,
      atFirst,
      infiniteAtStart: atFirst?.hasLeftNeighbor === true,
      afterLeftClickFromFirst: afterLeftClick,
      leftClickWrapped:
        atFirst?.title !== afterLeftClick?.title && afterLeftClick?.title,
      before,
      afterClick1,
      afterDrag,
      centerClickAdvanced: before?.title !== afterClick1?.title,
      dragMoved: afterClick1?.title !== afterDrag?.title,
    });

    await page.close();
  }

  await browser.close();
  console.log(JSON.stringify(report, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});