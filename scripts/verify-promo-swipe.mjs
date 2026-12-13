import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const baseUrl = process.argv[2] ?? "http://localhost:3000";
const outDir = path.resolve("artifacts/promo-swipe");
fs.mkdirSync(outDir, { recursive: true });

async function waitForModal(page) {
  await page.waitForSelector('[role="dialog"]', { timeout: 20000 });
  await page.waitForTimeout(800);
}

async function readIndex(page) {
  return page.evaluate(() => {
    const dots = [...document.querySelectorAll("button")].filter((b) =>
      (b.getAttribute("aria-label") ?? "").includes("Aktion") &&
      (b.getAttribute("aria-label") ?? "").includes("von"),
    );
    return dots.findIndex((d) => d.getAttribute("aria-current") === "true");
  });
}

async function goToIndex(page, index) {
  const label = `Aktion ${index + 1} von 3`;
  const dot = page.locator(`button[aria-label="${label}"]`);
  for (let attempt = 0; attempt < 3; attempt += 1) {
    if ((await readIndex(page)) === index) return;
    await dot.click({ force: true });
    await page.waitForTimeout(400);
  }
  if ((await readIndex(page)) !== index) {
    throw new Error(`goToIndex(${index}) failed`);
  }
}

function assertStep(before, after, label) {
  const delta = after - before;
  if (Math.abs(delta) > 1 || (delta !== 0 && delta !== 1 && delta !== -1)) {
    throw new Error(`${label}: ${before} -> ${after} (delta ${delta})`);
  }
}

async function cdpHorizontalSwipe(page, direction, { travelPx = 200, fast = false } = {}) {
  const viewport = page.locator('[aria-label="Aktionen"]');
  const box = await viewport.boundingBox();
  if (!box) throw new Error("track viewport missing");
  const y = box.y + box.height * 0.5;
  const centerX = box.x + box.width * 0.5;
  const isForward = direction === "forward";
  const signedTravel = isForward ? -Math.abs(travelPx) : Math.abs(travelPx);
  const startX = centerX - signedTravel / 2;
  const endX = centerX + signedTravel / 2;
  const steps = fast ? 6 : 14;
  const delay = fast ? 18 : 50;
  const client = await page.context().newCDPSession(page);
  await client.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: startX, y, radiusX: 1, radiusY: 1 }],
  });
  for (let i = 1; i <= steps; i++) {
    const x = startX + ((endX - startX) * i) / steps;
    await client.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x, y, radiusX: 1, radiusY: 1 }],
    });
    await page.waitForTimeout(delay);
  }
  await client.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await page.waitForTimeout(350);
}

async function cdpDiagonalSwipe(page, { dx = 80, dy = 140 } = {}) {
  const viewport = page.locator('[aria-label="Aktionen"]');
  const box = await viewport.boundingBox();
  if (!box) throw new Error("track viewport missing");
  const startX = box.x + box.width * 0.5;
  const startY = box.y + box.height * 0.55;
  const endX = startX - dx;
  const endY = startY - dy;
  const client = await page.context().newCDPSession(page);
  await client.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: startX, y: startY, radiusX: 1, radiusY: 1 }],
  });
  for (let i = 1; i <= 12; i++) {
    const x = startX + ((endX - startX) * i) / 12;
    const y = startY + ((endY - startY) * i) / 12;
    await client.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x, y, radiusX: 1, radiusY: 1 }],
    });
    await page.waitForTimeout(40);
  }
  await client.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await page.waitForTimeout(300);
}

const forwardVariants = [
  { travelPx: 40, fast: false },
  { travelPx: 55, fast: true },
  { travelPx: 90, fast: false },
  { travelPx: 120, fast: true },
  { travelPx: 160, fast: false },
  { travelPx: 200, fast: false },
  { travelPx: 240, fast: true },
  { travelPx: 280, fast: false },
  { travelPx: 300, fast: true },
  { travelPx: 320, fast: false },
];

const backwardVariants = [...forwardVariants];

const log = [];
const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
  deviceScaleFactor: 2,
});
const page = await context.newPage();
await page.goto(`${baseUrl}/promo-modal-test?count=3`, {
  waitUntil: "domcontentloaded",
});
await waitForModal(page);

for (let i = 0; i < 10; i++) {
  const variant = forwardVariants[i % forwardVariants.length];
  await goToIndex(page, 0);
  const before = await readIndex(page);
  if (before !== 0) throw new Error(`forward ${i + 1}: expected start 0, got ${before}`);
  await cdpHorizontalSwipe(page, "forward", variant);
  const after = await readIndex(page);
  assertStep(before, after, `forward from 0 #${i + 1}`);
  if (after !== 0 && after !== 1) {
    throw new Error(`forward from 0 #${i + 1}: ${before} -> ${after}`);
  }
  log.push(
    `forward-from-0 ${i + 1}: ${before} -> ${after} (${variant.travelPx}px${variant.fast ? ", fast" : ""})`,
  );
}

for (let i = 0; i < 10; i++) {
  const variant = backwardVariants[i % backwardVariants.length];
  await goToIndex(page, 2);
  const before = await readIndex(page);
  if (before !== 2) throw new Error(`backward ${i + 1}: expected start 2, got ${before}`);
  await cdpHorizontalSwipe(page, "backward", variant);
  const after = await readIndex(page);
  assertStep(before, after, `backward from 2 #${i + 1}`);
  if (after !== 1 && after !== 2) {
    throw new Error(`backward from 2 #${i + 1}: ${before} -> ${after}`);
  }
  log.push(
    `backward-from-2 ${i + 1}: ${before} -> ${after} (${variant.travelPx}px${variant.fast ? ", fast" : ""})`,
  );
}

for (let i = 0; i < 5; i++) {
  await goToIndex(page, 1);
  const before = await readIndex(page);
  await cdpDiagonalSwipe(page, { dx: 80, dy: 140 });
  const after = await readIndex(page);
  if (before !== after) {
    throw new Error(`diagonal ${i + 1}: ${before} -> ${after}`);
  }
  log.push(`diagonal ${i + 1}: stayed on ${after}`);
}

fs.writeFileSync(path.join(outDir, "swipe-test-log.txt"), `${log.join("\n")}\n`);
console.log(log.join("\n"));
console.log("PASS", path.join(outDir, "swipe-test-log.txt"));

await context.close();
await browser.close();