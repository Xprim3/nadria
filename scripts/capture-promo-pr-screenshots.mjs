import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const baseUrl = process.argv[2] ?? "http://localhost:3000";
const outDir = path.resolve("artifacts/promo-carousel");
fs.mkdirSync(outDir, { recursive: true });

async function waitForModal(page) {
  await page.waitForSelector('[role="dialog"]', { timeout: 20000 });
  await page.waitForFunction(
    () => {
      const imgs = document.querySelectorAll('[role="dialog"] img[alt="Aktuelle Aktion"]');
      return imgs.length > 0 && [...imgs].every((img) => img.naturalWidth > 0);
    },
    { timeout: 20000 },
  );
  await page.waitForTimeout(400);
}

async function midSwipeScreenshot(page, fromSlideIndex, shotPath) {
  await goToSlide(page, fromSlideIndex);
  const scroller = page.locator('[aria-label="Aktionen"]');
  const box = await scroller.boundingBox();
  if (!box) throw new Error("Scroller missing");
  const startX = box.x + box.width * 0.78;
  const endX = box.x + box.width * 0.22;
  const y = box.y + box.height * 0.5;
  const client = await page.context().newCDPSession(page);
  await client.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: startX, y, radiusX: 1, radiusY: 1 }],
  });
  const steps = 14;
  const mid = Math.floor(steps / 2);
  for (let i = 1; i <= steps; i++) {
    const x = startX + ((endX - startX) * i) / steps;
    await client.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x, y, radiusX: 1, radiusY: 1 }],
    });
    await page.waitForTimeout(50);
    if (i === mid) {
      await page.screenshot({ path: shotPath });
    }
  }
  await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await page.waitForTimeout(100);
}

async function goToSlide(page, index) {
  const scroller = page.locator('[aria-label="Aktionen"]');
  await scroller.evaluate((el, i) => {
    el.scrollTo({ left: i * el.clientWidth, behavior: "auto" });
  }, index);
  await page.waitForTimeout(350);
}

function rectsOverlap(a, b) {
  return !(
    a.right <= b.left ||
    a.left >= b.right ||
    a.bottom <= b.top ||
    a.top >= b.bottom
  );
}

async function assertNoNeighborPeekWhenSettled(page) {
  const result = await page.evaluate(() => {
    const scroller = document.querySelector('[aria-label="Aktionen"]');
    if (!scroller) return { ok: true };
    const viewport = scroller.getBoundingClientRect();
    const cards = [...scroller.querySelectorAll(".promo-poster-card")];
    let overlapping = 0;
    for (const card of cards) {
      const rect = card.getBoundingClientRect();
      const overlap =
        Math.min(rect.right, viewport.right) - Math.max(rect.left, viewport.left);
      if (overlap > 3) overlapping += 1;
    }
    if (overlapping > 1) {
      return { ok: false, reason: `${overlapping} cards overlap scroller` };
    }
    return { ok: true };
  });
  if (!result.ok) throw new Error(result.reason);
}

async function assertNoChromeOverlap(page) {
  const result = await page.evaluate(() => {
    const dialog = document.querySelector('[role="dialog"]');
    if (!dialog) return { ok: false, reason: "no dialog" };
    const cards = [...dialog.querySelectorAll(".promo-poster-card")];
    const close = dialog.querySelector(
      'button.rounded-full[aria-label="Schließen"]',
    );
    const dots = [...dialog.querySelectorAll("button")].filter((b) =>
      (b.getAttribute("aria-label") ?? "").includes("Aktion") &&
      (b.getAttribute("aria-label") ?? "").includes("von"),
    );
    const cardRects = cards.map((el) => el.getBoundingClientRect());
    const union = cardRects.reduce(
      (acc, r) => ({
        top: Math.min(acc.top, r.top),
        bottom: Math.max(acc.bottom, r.bottom),
        left: Math.min(acc.left, r.left),
        right: Math.max(acc.right, r.right),
      }),
      { top: Infinity, bottom: -Infinity, left: Infinity, right: -Infinity },
    );
    const closeRect = close?.getBoundingClientRect();
    const dotRects = dots.map((d) => d.getBoundingClientRect());
    for (const d of dotRects) {
      if (d.top < union.bottom - 1) {
        return { ok: false, reason: "dots overlap card area" };
      }
    }
    if (closeRect) {
      const closeCenter = {
        x: (closeRect.left + closeRect.right) / 2,
        y: (closeRect.top + closeRect.bottom) / 2,
      };
      const onCard = cardRects.some(
        (r) =>
          closeCenter.x >= r.left &&
          closeCenter.x <= r.right &&
          closeCenter.y >= r.top &&
          closeCenter.y <= r.bottom,
      );
      if (onCard) return { ok: false, reason: "close button over card" };
    }
  for (const card of cards) {
      const img = card.querySelector("img");
      const cr = card.getBoundingClientRect();
      const ir = img?.getBoundingClientRect();
      if (!ir || ir.width < 1) continue;
      const ratio = ir.width / ir.height;
      const natural = img.naturalWidth / img.naturalHeight;
      if (Math.abs(ratio - natural) > 0.03) {
        return { ok: false, reason: "image aspect cropped in card" };
      }
      if (ir.width > cr.width + 1 || ir.height > cr.height + 1) {
        return { ok: false, reason: "image exceeds card" };
      }
    }
    return { ok: true };
  });
  if (!result.ok) throw new Error(result.reason);
}

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
  deviceScaleFactor: 2,
});
const page = await context.newPage();
await page.goto(`${baseUrl}/promo-modal-test?count=3`, { waitUntil: "networkidle" });
await waitForModal(page);

for (let i = 0; i < 3; i++) {
  await goToSlide(page, i);
  await assertNoChromeOverlap(page);
  await page.screenshot({
    path: path.join(outDir, `after-390x844-slide${i + 1}-settled.png`),
  });
  console.log(`slide ${i + 1} settled`);
}

await midSwipeScreenshot(
  page,
  0,
  path.join(outDir, "after-390x844-mid-swipe-1-2.png"),
);
console.log("mid 1-2");
await goToSlide(page, 0);

await midSwipeScreenshot(
  page,
  1,
  path.join(outDir, "after-390x844-mid-swipe-2-3.png"),
);
console.log("mid 2-3");

await context.close();

const desktop = await browser.newContext({
  viewport: { width: 1440, height: 900 },
});
const pageDesk = await desktop.newPage();
await pageDesk.goto(`${baseUrl}/promo-modal-test?count=3`, {
  waitUntil: "networkidle",
});
await waitForModal(pageDesk);
for (let i = 0; i < 3; i++) {
  await goToSlide(pageDesk, i);
  await assertNoChromeOverlap(pageDesk);
  await assertNoNeighborPeekWhenSettled(pageDesk);
  const pathShot = path.join(outDir, `after-1440x900-slide${i + 1}-settled.png`);
  await pageDesk.screenshot({ path: pathShot });
  console.log(`desktop slide ${i + 1}`);
}
await desktop.close();

const tablet = await browser.newContext({
  viewport: { width: 768, height: 1024 },
});
const pageTablet = await tablet.newPage();
await pageTablet.goto(`${baseUrl}/promo-modal-test?count=3`, {
  waitUntil: "networkidle",
});
await waitForModal(pageTablet);
await goToSlide(pageTablet, 1);
await assertNoChromeOverlap(pageTablet);
await assertNoNeighborPeekWhenSettled(pageTablet);
await pageTablet.screenshot({
  path: path.join(outDir, "after-768x1024-slide2-settled.png"),
});
console.log("tablet slide 2");
await tablet.close();

await browser.close();

const prDir = "/opt/cursor/artifacts/promo-carousel";
fs.mkdirSync(prDir, { recursive: true });
const copies = [
  ["after-390x844-slide1-settled.png", "after-390x844-settled.png"],
  ["after-390x844-mid-swipe-1-2.png", "after-390x844-mid-swipe.png"],
  ["after-390x844-mid-swipe-2-3.png", "after-390x844-mid-swipe-2-3.png"],
  ["after-1440x900-slide1-settled.png", "after-1440x900-slide1.png"],
  ["after-1440x900-slide2-settled.png", "after-1440x900-slide2.png"],
  ["after-1440x900-slide3-settled.png", "after-1440x900-slide3.png"],
  ["after-768x1024-slide2-settled.png", "after-768x1024-slide2.png"],
];
for (const [from, to] of copies) {
  fs.copyFileSync(path.join(outDir, from), path.join(prDir, to));
}
console.log("PR artifacts updated in", prDir);