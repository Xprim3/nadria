import { chromium, devices } from "playwright";
import fs from "node:fs";
import path from "node:path";

const baseUrl = process.argv[2] ?? "http://localhost:3000";
const runs = Number.parseInt(process.argv[3] ?? "25", 10);
const outDir = path.resolve("artifacts/promo-close");
fs.mkdirSync(outDir, { recursive: true });

async function waitForModal(page) {
  await page.waitForSelector('[role="dialog"]', { timeout: 20000 });
  await page.waitForTimeout(600);
}

async function modalOpen(page) {
  return page.locator('[role="dialog"]').isVisible().catch(() => false);
}

async function resetHarness(page) {
  await page.goto(`${baseUrl}/promo-modal-test?count=3`, {
    waitUntil: "domcontentloaded",
  });
  await waitForModal(page);
}

async function swipeForward(page) {
  const viewport = page.locator('[aria-label="Aktionen"]');
  const box = await viewport.boundingBox();
  if (!box) throw new Error("track missing");
  const y = box.y + box.height * 0.5;
  const startX = box.x + box.width * 0.8;
  const endX = box.x + box.width * 0.2;
  const client = await page.context().newCDPSession(page);
  await client.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: startX, y, radiusX: 1, radiusY: 1 }],
  });
  for (let i = 1; i <= 10; i++) {
    const x = startX + ((endX - startX) * i) / 10;
    await client.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x, y, radiusX: 1, radiusY: 1 }],
    });
    await page.waitForTimeout(30);
  }
  await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
}

async function swipeMidThenRelease(page) {
  const viewport = page.locator('[aria-label="Aktionen"]');
  const box = await viewport.boundingBox();
  if (!box) throw new Error("track missing");
  const y = box.y + box.height * 0.5;
  const startX = box.x + box.width * 0.75;
  const midX = box.x + box.width * 0.45;
  const client = await page.context().newCDPSession(page);
  await client.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: startX, y, radiusX: 1, radiusY: 1 }],
  });
  for (let i = 1; i <= 5; i++) {
    const x = startX + ((midX - startX) * i) / 5;
    await client.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x, y, radiusX: 1, radiusY: 1 }],
    });
    await page.waitForTimeout(40);
  }
}

async function bodyOverflowHidden(page) {
  return page.evaluate(() => document.body.style.overflow === "hidden");
}

const failures = [];
const log = [];

async function runCase(name, viewport, fn, { expectOpenAtEnd = false } = {}) {
  const browser = await chromium.launch();
  const context = await browser.newContext({
    ...devices["iPhone 13"],
    viewport,
    hasTouch: true,
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });

  let stuck = 0;
  for (let i = 0; i < runs; i++) {
    await resetHarness(page);
    try {
      await fn(page);
    } catch (err) {
      failures.push(`${name} #${i + 1}: ${err.message}`);
      stuck += 1;
      continue;
    }
    await page.waitForTimeout(520);
    const open = await modalOpen(page);
    const overflow = await bodyOverflowHidden(page);
    if (expectOpenAtEnd) {
      if (!open) {
        stuck += 1;
        failures.push(`${name} #${i + 1}: modal did not reopen`);
      }
      continue;
    }
    if (open || overflow) {
      stuck += 1;
      failures.push(
        `${name} #${i + 1}: modal still open=${open} body overflow hidden=${overflow}`,
      );
    }
  }
  log.push(`${name} (${viewport.width}x${viewport.height}) x${runs}: stuck=${stuck}, consoleErrors=${errors.length}`);
  if (errors.length) failures.push(`${name}: console: ${errors.slice(0, 3).join(" | ")}`);
  await browser.close();
}

await runCase("close-after-swipe-50ms", { width: 390, height: 844 }, async (page) => {
  await swipeForward(page);
  await page.waitForTimeout(50);
  await page.locator('button[aria-label="Schließen"]').nth(1).click();
});

await runCase("close-mid-swipe", { width: 390, height: 844 }, async (page) => {
  const viewport = page.locator('[aria-label="Aktionen"]');
  const box = await viewport.boundingBox();
  if (!box) throw new Error("track missing");
  const y = box.y + box.height * 0.5;
  const startX = box.x + box.width * 0.75;
  const midX = box.x + box.width * 0.45;
  await page.mouse.move(startX, y);
  await page.mouse.down();
  await page.mouse.move(midX, y, { steps: 5 });
  await page.evaluate(() => {
    window.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    );
  });
  await page.mouse.up();
});

await runCase("reopen-after-close", { width: 390, height: 844 }, async (page) => {
  await page.locator('button[aria-label="Schließen"]').nth(1).click();
  await page.waitForTimeout(350);
  await page.evaluate(() => {
    localStorage.removeItem("adriade-promo-modal-dismiss");
  });
  await page.goto(`${baseUrl}/promo-modal-test?count=3`, {
    waitUntil: "domcontentloaded",
  });
  await page.waitForSelector('[role="dialog"]', { timeout: 10000 });
}, { expectOpenAtEnd: true });

await runCase("double-tap-close", { width: 390, height: 844 }, async (page) => {
  const btn = page.locator('button[aria-label="Schließen"]').nth(1);
  await btn.click();
  await btn.click({ force: true });
});

await runCase("backdrop-tap", { width: 390, height: 844 }, async (page) => {
  await page.locator('button[aria-label="Schließen"]').first().click({
    position: { x: 20, y: 20 },
  });
});

await runCase("backdrop-after-swipe-settled", { width: 390, height: 844 }, async (page) => {
  await swipeForward(page);
  await page.waitForTimeout(320);
  await page.locator('button[aria-label="Schließen"]').first().click({
    position: { x: 20, y: 20 },
  });
});

await runCase("escape-after-swipe", { width: 390, height: 844 }, async (page) => {
  await swipeForward(page);
  await page.waitForTimeout(80);
  await page.keyboard.press("Escape");
});

await runCase("close-desktop", { width: 1440, height: 900 }, async (page) => {
  await swipeForward(page);
  await page.waitForTimeout(50);
  await page.locator('button[aria-label="Schließen"]').nth(1).click();
});

const report = `${log.join("\n")}\n${failures.length ? `FAILURES:\n${failures.join("\n")}` : "ALL PASS"}\n`;
fs.writeFileSync(path.join(outDir, "close-test-log.txt"), report);
console.log(report);
if (failures.length) process.exit(1);