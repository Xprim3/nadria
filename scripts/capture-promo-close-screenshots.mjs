import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const baseUrl = process.argv[2] ?? "http://localhost:3000";
const artifactRoot = "/opt/cursor/artifacts/promo-close";
fs.mkdirSync(artifactRoot, { recursive: true });

async function captureViewport(page, viewport, name) {
  await page.setViewportSize(viewport);
  await page.goto(`${baseUrl}/promo-modal-test?count=3`, {
    waitUntil: "domcontentloaded",
  });
  await page.waitForSelector('[role="dialog"]');
  await page.waitForTimeout(700);
  await page.screenshot({
    path: path.join(artifactRoot, `${name}-open.png`),
  });
  const panel = page.locator('[role="dialog"] > .relative.z-10').first();
  await page.locator('button[aria-label="Schließen"]').nth(1).click();
  await page.waitForTimeout(80);
  await page.screenshot({
    path: path.join(artifactRoot, `${name}-closing-mid.png`),
  });
  await page.waitForTimeout(250);
  await page.screenshot({
    path: path.join(artifactRoot, `${name}-closed.png`),
    fullPage: true,
  });
}

const browser = await chromium.launch();
const page = await browser.newPage();
await captureViewport(page, { width: 390, height: 844 }, "390x844");
await captureViewport(page, { width: 1440, height: 900 }, "1440x900");
await browser.close();
console.log("Screenshots in", artifactRoot);