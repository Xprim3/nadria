import { chromium } from "playwright";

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
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  let failed = false;

  for (const { width, height, hasTouch, name } of [
  { name: "390", width: 390, height: 844, hasTouch: true },
  { name: "768", width: 768, height: 900, hasTouch: true },
  { name: "1440", width: 1440, height: 900, hasTouch: false },
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      hasTouch,
      isMobile: hasTouch,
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

    await page.keyboard.press("Escape");
    await page.locator("#teller [role=region]").evaluate((el) =>
      el.scrollIntoView({ block: "center", behavior: "instant" }),
    );
    await page.waitForTimeout(400);
    const beforeSwipe = await readCarousel(page);

    const carousel = page.locator("#teller [aria-label='Teller-Karussell']");
    const box = await carousel.boundingBox();
    let touchResult;
    if (box && hasTouch) {
      const y = box.y + box.height / 2;
      const fromX = box.x + box.width * 0.78;
      const toX = box.x + box.width * 0.22;
      const session = await page.context().newCDPSession(page);
      const swipe = async (x1, y1, x2, y2) => {
        for (let i = 0; i <= 14; i++) {
          const x = x1 + ((x2 - x1) * i) / 14;
          const y = y1 + ((y2 - y1) * i) / 14;
          await session.send("Input.dispatchTouchEvent", {
            type: i === 0 ? "touchStart" : "touchMove",
            touchPoints: [{ x, y }],
          });
          await page.waitForTimeout(16);
        }
        await session.send("Input.dispatchTouchEvent", {
          type: "touchEnd",
          touchPoints: [],
        });
        await page.waitForTimeout(750);
      };
      await swipe(fromX, y, toX, y);
      const next = await readCarousel(page);
      touchResult = next;
      if (next.title === beforeSwipe.title || next.scrollY !== beforeSwipe.scrollY) failed = true;
      await swipe(toX, y, fromX, y);
      if ((await readCarousel(page)).title !== beforeSwipe.title) failed = true;
      // Cross the loop boundary from the first dish to the last.
      await swipe(toX, y, fromX, y);
      const last = await readCarousel(page);
      await swipe(fromX, y, fromX - 10, y - 150);
      const vertical = await readCarousel(page);
      if (vertical.scrollY <= last.scrollY || vertical.title !== last.title) failed = true;
      const tabs = page.locator("#teller [role=tab]");
      const loopOk = (await tabs.last().getAttribute("aria-selected")) === "true";
      await page.touchscreen.tap(box.x + box.width / 2, y - 150);
      await page.waitForTimeout(700);
      const tapOk = (await readCarousel(page)).title === beforeSwipe.title;
      console.log({ name, loopOk, tapOk, verticalScroll: vertical.scrollY - last.scrollY });
      if (!loopOk || !tapOk) failed = true;
      await session.detach();
    } else if (box) {
      const y = box.y + box.height / 2;
      await page.mouse.move(box.x + box.width * 0.78, y);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width * 0.22, y, { steps: 18 });
      await page.mouse.up();
      await page.waitForTimeout(900);
    }

    const afterSwipe = hasTouch ? touchResult : await readCarousel(page);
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