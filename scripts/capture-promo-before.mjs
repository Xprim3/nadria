import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const baseUrl = process.argv[2] ?? "http://localhost:3001";
const outDir = path.resolve("artifacts/promo-carousel/before");
fs.mkdirSync(outDir, { recursive: true });

async function waitForModal(page) {
  await page.waitForSelector('[role="dialog"]', { timeout: 15000 });
  await page.waitForTimeout(600);
}

async function swipeMid(page) {
  const scroller = page.locator('[aria-label="Aktionen"]');
  const box = await scroller.boundingBox();
  if (!box) return;
  const startX = box.x + box.width * 0.78;
  const endX = box.x + box.width * 0.22;
  const y = box.y + box.height * 0.5;
  const client = await page.context().newCDPSession(page);
  await client.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: startX, y, radiusX: 1, radiusY: 1 }],
  });
  for (let i = 1; i <= 12; i++) {
    const x = startX + ((endX - startX) * i) / 12;
    await client.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x, y, radiusX: 1, radiusY: 1 }],
    });
    await page.waitForTimeout(40);
  }
  await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await page.waitForTimeout(200);
}

const shots = [
  { name: "390x844-settled", w: 390, h: 844, swipe: false },
  { name: "390x844-mid-swipe", w: 390, h: 844, swipe: true },
  { name: "375x667-mid-swipe", w: 375, h: 667, swipe: true },
];

const browser = await chromium.launch();
for (const shot of shots) {
  const context = await browser.newContext({
    viewport: { width: shot.w, height: shot.h },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();
  await page.goto(`${baseUrl}/promo-modal-test?count=3`, { waitUntil: "networkidle" });
  await waitForModal(page);
  if (shot.swipe) await swipeMid(page);
  await page.screenshot({ path: path.join(outDir, `${shot.name}.png`) });
  await context.close();
  console.log("captured", shot.name);
}
await browser.close();