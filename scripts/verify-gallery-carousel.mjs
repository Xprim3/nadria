import { chromium, devices } from "playwright";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:3055";
const HOMEPAGE_LAB_PROMO_DISMISS_SIGNATURE =
  "live-christmas|live-menu|live-pizza";

async function dismissPromo(page) {
  await page.addInitScript((signature) => {
    localStorage.setItem(
      "adriade-promo-modal-dismiss",
      JSON.stringify({ at: Date.now(), signature, path: signature }),
    );
  }, HOMEPAGE_LAB_PROMO_DISMISS_SIGNATURE);
}

async function readCarousel(page) {
  return page.evaluate(() => {
    const root = document.querySelector("#teller [aria-label='Teller-Karussell']");
    if (!root) return null;
    const center = root.scrollLeft + root.clientWidth / 2;
    const slides = [...root.querySelectorAll("[data-dish-slide]")];
    let title = null;
    let bestDist = Number.POSITIVE_INFINITY;
    slides.forEach((slide) => {
      const sc = slide.offsetLeft + slide.offsetWidth / 2;
      const dist = Math.abs(sc - center);
      if (dist < bestDist) {
        bestDist = dist;
        title = slide.querySelector("h3")?.textContent?.trim() ?? null;
      }
    });
    return { scrollY: window.scrollY, scrollLeft: root.scrollLeft, title };
  });
}

async function waitForStableScrollY(page, ms, label) {
  const samples = [];
  const started = Date.now();
  while (Date.now() - started < ms) {
    const scrollY = await page.evaluate(() => window.scrollY);
    samples.push(scrollY);
    await page.waitForTimeout(250);
  }
  const max = Math.max(...samples);
  return { label, maxScrollY: max, samples };
}

async function main() {
  const browser = await chromium.launch();
  let failed = false;

  for (const { width, height, hasTouch, name } of [
  { name: "390", width: 390, height: 844, hasTouch: true },
  { name: "768", width: 768, height: 900, hasTouch: true },
  { name: "1440", width: 1440, height: 900, hasTouch: false },
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      hasTouch,
    });
    await dismissPromo(page);
    await page.goto(`${BASE}/homepage-lab`, { waitUntil: "load", timeout: 120000 });
    await page.waitForTimeout(500);
    const initial = await readCarousel(page);
    const stable = await waitForStableScrollY(page, 3500, name);
    const afterWait = await readCarousel(page);
    const loadOk = stable.maxScrollY < 8;
    console.log(
      JSON.stringify({
        viewport: name,
        loadOk,
        initialScrollY: initial?.scrollY,
        after3_5sScrollY: afterWait?.scrollY,
        stable,
        initialTitle: initial?.title,
        afterTitle: afterWait?.title,
      }),
    );
    if (!loadOk) failed = true;

    await page.locator("#teller").scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    const beforeSwipe = await readCarousel(page);

    const carousel = page.locator("#teller [aria-label='Teller-Karussell']");
    const box = await carousel.boundingBox();
    if (box && hasTouch) {
      const y = box.y + box.height / 2;
      const fromX = box.x + box.width * 0.78;
      const toX = box.x + box.width * 0.22;
      await page.touchscreen.tap(fromX, y);
      await page.waitForTimeout(100);
      await page.touchscreen.swipe(fromX, y, toX, y, 280);
      await page.waitForTimeout(900);
    } else if (box) {
      const y = box.y + box.height / 2;
      await page.mouse.move(box.x + box.width * 0.78, y);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width * 0.22, y, { steps: 18 });
      await page.mouse.up();
      await page.waitForTimeout(900);
    }

    const afterSwipe = await readCarousel(page);
    const swipeOk =
      beforeSwipe?.title &&
      afterSwipe?.title &&
      beforeSwipe.title !== afterSwipe.title;
    console.log(
      JSON.stringify({
        viewport: name,
        swipeOk,
        beforeSwipeTitle: beforeSwipe?.title,
        afterSwipeTitle: afterSwipe?.title,
        scrollLeftBefore: beforeSwipe?.scrollLeft,
        scrollLeftAfter: afterSwipe?.scrollLeft,
      }),
    );
    if (!swipeOk) failed = true;

    await page.close();
  }

  await browser.close();
  if (failed) process.exit(1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});