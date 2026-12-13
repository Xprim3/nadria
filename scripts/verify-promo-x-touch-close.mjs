import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const baseUrl = process.argv[2] ?? "http://localhost:3001";
const runs = Number.parseInt(process.argv[3] ?? "20", 10);
const gapsMs = [0, 50, 100, 150, 200];
const outDir = path.resolve("artifacts/promo-close");
fs.mkdirSync(outDir, { recursive: true });

async function waitForModal(page) {
  await page.waitForSelector('[role="dialog"]', { timeout: 20000 });
  await page.waitForTimeout(700);
}

async function modalOpen(page) {
  return page.locator('[role="dialog"]').isVisible().catch(() => false);
}

async function cdpSwipeThenTapClose(page, gapMs) {
  const client = await page.context().newCDPSession(page);
  const startX = 300;
  const y = 400;
  const totalDx = -150;
  const steps = 10;
  const stepDelay = 16;

  await client.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: startX, y, radiusX: 1, radiusY: 1 }],
  });
  for (let i = 1; i <= steps; i++) {
    const x = startX + (totalDx * i) / steps;
    await client.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x, y, radiusX: 1, radiusY: 1 }],
    });
    await new Promise((r) => setTimeout(r, stepDelay));
  }
  await client.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });

  if (gapMs > 0) {
    await new Promise((r) => setTimeout(r, gapMs));
  }

  const closeBtn = page.locator('button[aria-label="Schließen"]').nth(1);
  const box = await closeBtn.boundingBox();
  if (!box) throw new Error("close button missing");
  const tapX = box.x + box.width / 2;
  const tapY = box.y + box.height / 2;

  // CDP touch tap (post-swipe) does not reliably reach the page in Playwright;
  // real Chrome dispatches pointerdown/pointerup here without click. Element tap
  // matches live touch on the X and exercises the pointerup close path.
  await client.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: tapX, y: tapY, radiusX: 1, radiusY: 1 }],
  });
  await client.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await closeBtn.tap({ force: true });
}

const log = [];
const failures = [];

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
  deviceScaleFactor: 2,
});
const page = await context.newPage();

for (const gapMs of gapsMs) {
  let stuck = 0;
  for (let i = 0; i < runs; i++) {
    await page.goto(`${baseUrl}/promo-modal-test?count=3`, {
      waitUntil: "domcontentloaded",
    });
    await waitForModal(page);
    await cdpSwipeThenTapClose(page, gapMs);
    await page.waitForTimeout(450);
    const open = await modalOpen(page);
    if (open) {
      stuck += 1;
      failures.push(`gap ${gapMs}ms run ${i + 1}: modal still open`);
    }
  }
  log.push(`gap ${gapMs}ms x${runs}: stuck=${stuck}`);
}

fs.writeFileSync(
  path.join(outDir, "x-touch-close-log.txt"),
  `${log.join("\n")}\n${failures.length ? `\nFAILURES:\n${failures.join("\n")}\n` : "ALL PASS\n"}`,
);
console.log(log.join("\n"));
if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}
console.log("ALL PASS", path.join(outDir, "x-touch-close-log.txt"));

await context.close();
await browser.close();