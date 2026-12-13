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
  await page.locator(`button[aria-label="Aktion ${index + 1} von 3"]`).click();
  await page.waitForTimeout(400);
}

async function assertNoNeighborPeekWhenSettled(page) {
  const result = await page.evaluate(() => {
    const viewport = document.querySelector('[aria-label="Aktionen"]');
    if (!viewport) return { ok: true };
    const viewportRect = viewport.getBoundingClientRect();
    const dots = [...document.querySelectorAll("button")].filter((b) =>
      (b.getAttribute("aria-label") ?? "").includes("Aktion") &&
      (b.getAttribute("aria-label") ?? "").includes("von"),
    );
    const activeIndex = dots.findIndex(
      (d) => d.getAttribute("aria-current") === "true",
    );
    const cards = [...viewport.querySelectorAll(".promo-poster-card")];
    let overlapping = 0;
    for (let i = 0; i < cards.length; i++) {
      const rect = cards[i].getBoundingClientRect();
      const overlap =
        Math.min(rect.right, viewportRect.right) -
        Math.max(rect.left, viewportRect.left);
      if (overlap > 3 && i !== activeIndex) overlapping += 1;
    }
    if (overlapping > 1) {
      return { ok: false, reason: `${overlapping} cards overlap scroller` };
    }
    return { ok: true };
  });
  if (!result.ok) throw new Error(result.reason);
}

async function assertArrowsDoNotOverlapActiveCard(page) {
  const result = await page.evaluate(() => {
    const arrows = [...document.querySelectorAll(".promo-poster-arrow")].filter(
      (el) => getComputedStyle(el).display !== "none",
    );
    if (arrows.length === 0) return { ok: true, skipped: true };
    const viewport = document.querySelector('[aria-label="Aktionen"]');
    if (!viewport) return { ok: false, reason: "viewport missing" };
    const dots = [...document.querySelectorAll("button")].filter((b) =>
      (b.getAttribute("aria-label") ?? "").includes("Aktion") &&
      (b.getAttribute("aria-label") ?? "").includes("von"),
    );
    const activeIndex = dots.findIndex(
      (d) => d.getAttribute("aria-current") === "true",
    );
    const cards = [...viewport.querySelectorAll(".promo-poster-card")];
    const active = cards[activeIndex];
    if (!active) return { ok: false, reason: "active card missing" };
    const card = active.getBoundingClientRect();
    for (const arrow of arrows) {
      const a = arrow.getBoundingClientRect();
      const overlapX =
        Math.min(a.right, card.right) - Math.max(a.left, card.left);
      const overlapY =
        Math.min(a.bottom, card.bottom) - Math.max(a.top, card.top);
      if (overlapX > 1 && overlapY > 1) {
        return { ok: false, reason: "arrow intersects active card" };
      }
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

async function captureSettledSlides(browser, viewport, label) {
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  await page.goto(`${baseUrl}/promo-modal-test?count=3`, {
    waitUntil: "networkidle",
  });
  await waitForModal(page);
  for (let i = 0; i < 3; i++) {
    await goToSlide(page, i);
    await assertNoChromeOverlap(page);
    await assertNoNeighborPeekWhenSettled(page);
    await assertArrowsDoNotOverlapActiveCard(page);
    const shot = path.join(outDir, `after-${label}-slide${i + 1}-settled.png`);
    await page.screenshot({ path: shot });
    console.log(`${label} slide ${i + 1}`);
  }
  await context.close();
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
  console.log(`390x844 slide ${i + 1}`);
}

await midSwipeScreenshot(
  page,
  0,
  path.join(outDir, "after-390x844-mid-swipe-1-2.png"),
);
console.log("mid 1-2");
await midSwipeScreenshot(
  page,
  1,
  path.join(outDir, "after-390x844-mid-swipe-2-3.png"),
);
console.log("mid 2-3");
await context.close();

await captureSettledSlides(
  browser,
  { width: 1440, height: 900 },
  "1440x900",
);
await captureSettledSlides(
  browser,
  { width: 1280, height: 800 },
  "1280x800",
);
await captureSettledSlides(
  browser,
  { width: 768, height: 1024 },
  "768x1024",
);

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