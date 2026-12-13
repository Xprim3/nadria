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
  await page.locator(`button[aria-label="Aktion ${index + 1} von 3"]`).click();
  await page.waitForTimeout(400);
}

async function cdpSwipe(page, direction, { fast = false } = {}) {
  const viewport = page.locator('[aria-label="Aktionen"]');
  const box = await viewport.boundingBox();
  if (!box) throw new Error("track viewport missing");
  const y = box.y + box.height * 0.5;
  const isForward = direction === "forward";
  const steps = fast ? 8 : 14;
  const delay = fast ? 25 : 45;
  const startX = isForward
    ? box.x + box.width * 0.82
    : box.x + box.width * 0.18;
  const endX = isForward
    ? box.x + box.width * 0.18
    : box.x + box.width * 0.82;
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

async function cdpVerticalSwipe(page) {
  const viewport = page.locator('[aria-label="Aktionen"]');
  const box = await viewport.boundingBox();
  if (!box) throw new Error("track viewport missing");
  const x = box.x + box.width * 0.5;
  const startY = box.y + box.height * 0.75;
  const endY = box.y + box.height * 0.25;
  const client = await page.context().newCDPSession(page);
  await client.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x, y: startY, radiusX: 1, radiusY: 1 }],
  });
  for (let i = 1; i <= 12; i++) {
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

async function historyLength(page) {
  return page.evaluate(() => window.history.length);
}

const log = [];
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
await goToIndex(page, 0);

const forwardModes = [
  { fast: false },
  { fast: false },
  { fast: true },
  { fast: false },
  { fast: false },
];
for (let i = 0; i < 10; i++) {
  const before = await readIndex(page);
  const mode = forwardModes[i % forwardModes.length] ?? { fast: false };
  await cdpSwipe(page, "forward", mode);
  const after = await readIndex(page);
  if (before < 2 && after !== before + 1) {
    throw new Error(`forward swipe ${i + 1}: ${before} -> ${after} (delta ${after - before})`);
  }
  if (before === 2 && after !== 2) {
    throw new Error(`forward swipe ${i + 1} at last slide: ${before} -> ${after}`);
  }
  log.push(`forward ${i + 1}: ${before} -> ${after}${mode.fast ? " (fast)" : ""}`);
}

await goToIndex(page, 2);
for (let i = 0; i < 10; i++) {
  const before = await readIndex(page);
  await cdpSwipe(page, "backward", { fast: i % 3 === 0 });
  const after = await readIndex(page);
  const delta = after - before;
  if (before > 0 && after !== before - 1) {
    throw new Error(`backward swipe ${i + 1}: ${before} -> ${after} (delta ${delta})`);
  }
  if (before === 0 && after !== 0) {
    throw new Error(`backward swipe ${i + 1} at first slide: ${before} -> ${after}`);
  }
  log.push(`backward ${i + 1}: ${before} -> ${after}`);
}

await goToIndex(page, 1);
const beforeVertical = await readIndex(page);
await cdpVerticalSwipe(page);
const afterVertical = await readIndex(page);
if (beforeVertical !== afterVertical) {
  throw new Error(`vertical swipe changed slide: ${beforeVertical} -> ${afterVertical}`);
}
log.push(`vertical: stayed on ${afterVertical}`);

await goToIndex(page, 0);
const historyBefore = await historyLength(page);
await cdpSwipe(page, "backward");
const historyAfter = await historyLength(page);
if (historyAfter !== historyBefore) {
  throw new Error("history length changed after edge swipe attempt from slide 0");
}
log.push("edge slide 1: history unchanged");

fs.writeFileSync(path.join(outDir, "swipe-test-log.txt"), `${log.join("\n")}\n`);
console.log(log.join("\n"));
console.log("PASS", path.join(outDir, "swipe-test-log.txt"));

await context.close();
await browser.close();