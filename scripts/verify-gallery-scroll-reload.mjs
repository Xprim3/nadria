import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:3055";
const OUT_DIR = process.env.OUT_DIR ?? "/opt/cursor/artifacts/gallery-fix";
const WIDTHS = [390, 768, 1440];

const HOMEPAGE_LAB_PROMO_DISMISS_SIGNATURE =
  "live-christmas|live-menu|live-pizza";

async function prepPage(page) {
  await page.addInitScript((signature) => {
    localStorage.setItem(
      "adriade-promo-modal-dismiss",
      JSON.stringify({ at: Date.now(), signature, path: signature }),
    );
  }, HOMEPAGE_LAB_PROMO_DISMISS_SIGNATURE);
}

async function readTop(page) {
  return page.evaluate(() => ({
    scrollY: window.scrollY,
    heroTop: document.getElementById("top")?.getBoundingClientRect().top ?? null,
  }));
}

async function readCarouselTitle(page) {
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
    return { title, scrollLeft: root.scrollLeft };
  });
}

async function swipeNext(page, hasTouch, box) {
  const y = box.y + box.height / 2;
  const fromX = box.x + box.width * 0.78;
  const toX = box.x + box.width * 0.22;
  await page.mouse.move(fromX, y);
  await page.mouse.down();
  await page.mouse.move(toX, y, { steps: 24 });
  await page.mouse.up();
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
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
    await prepPage(page);
    await page.goto(`${BASE}/homepage-lab`, { waitUntil: "load", timeout: 120000 });
    await page.waitForTimeout(1200);

    await page.locator("#teller").scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    const galleryScrollY = await readTop(page);

    await page.reload({ waitUntil: "load" });
    await page.waitForTimeout(2000);
    const afterReload = await readTop(page);
    await page.screenshot({
      path: path.join(OUT_DIR, `reload-top-${name}.png`),
      fullPage: false,
    });

    const reloadOk = afterReload.scrollY < 24 && (afterReload.heroTop ?? 0) >= -8;
    console.log(
      JSON.stringify({
        viewport: name,
        reloadOk,
        galleryScrollY: galleryScrollY.scrollY,
        afterReloadScrollY: afterReload.scrollY,
        heroTop: afterReload.heroTop,
      }),
    );
    if (!reloadOk) failed = true;

    if (name === "390") {
      await page.locator("#teller").scrollIntoViewIfNeeded();
      await page.waitForTimeout(500);
      const carousel = page.locator("#teller [aria-label='Teller-Karussell']");
      const box = await carousel.boundingBox();
      const before = await readCarouselTitle(page);
      if (box) {
        await swipeNext(page, hasTouch, box);
        await page.waitForTimeout(900);
      }
      const after1 = await readCarouselTitle(page);
      const swipe1Ok = before?.title && after1?.title && before.title !== after1.title;
      console.log(
        JSON.stringify({
          viewport: name,
          swipe1Ok,
          before: before?.title,
          after1: after1?.title,
        }),
      );
      if (!swipe1Ok) failed = true;
    }

    await page.close();
  }

  const hashPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await prepPage(hashPage);
  await hashPage.goto(`${BASE}/homepage-lab#about`, { waitUntil: "load", timeout: 120000 });
  await hashPage.waitForTimeout(1500);
  const aboutRect = await hashPage.evaluate(() => {
    const el = document.getElementById("about");
    return el?.getBoundingClientRect().top ?? null;
  });
  const hashOk = aboutRect !== null && aboutRect < 120 && aboutRect > -40;
  console.log(JSON.stringify({ hashAboutOk: hashOk, aboutTop: aboutRect }));
  if (!hashOk) failed = true;
  await hashPage.close();

  await browser.close();
  if (failed) process.exit(1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});