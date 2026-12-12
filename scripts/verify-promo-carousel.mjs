/**
 * Promo carousel verification: aspect ratios, visibility, touch swipe mid-frame.
 * Usage: node scripts/verify-promo-carousel.mjs [--base-url=http://localhost:3000]
 */
import { chromium, devices } from "playwright";
import fs from "node:fs";
import path from "node:path";

const baseUrl =
  process.argv.find((arg) => arg.startsWith("--base-url="))?.split("=")[1] ??
  "http://localhost:3000";

const outDir = path.resolve("artifacts/promo-carousel");
fs.mkdirSync(outDir, { recursive: true });

const viewports = [
  { name: "375x667", width: 375, height: 667, touch: true },
  { name: "390x844", width: 390, height: 844, touch: true },
  { name: "768x1024", width: 768, height: 1024, touch: false },
  { name: "1440x900", width: 1440, height: 900, touch: false },
];

const promoCounts = [1, 2, 3];

function assertAspect(imgBox, naturalW, naturalH, label) {
  const expectedRatio = naturalW / naturalH;
  const boxRatio = imgBox.width / imgBox.height;
  const diff = Math.abs(expectedRatio - boxRatio);
  if (diff > 0.02) {
    throw new Error(
      `${label}: aspect mismatch expected ${expectedRatio.toFixed(3)} got ${boxRatio.toFixed(3)}`,
    );
  }
}

async function waitForModal(page) {
  await page.waitForSelector('[role="dialog"]', { timeout: 15000 });
  await page.waitForTimeout(600);
}

async function readVisibleImages(page) {
  return page.evaluate(() => {
    const dialog = document.querySelector('[role="dialog"]');
    if (!dialog) return [];
    const imgs = [...dialog.querySelectorAll("img[alt='Aktuelle Aktion']")];
    return imgs.map((img) => {
      const el = img;
      const rect = el.getBoundingClientRect();
      return {
        naturalW: el.naturalWidth,
        naturalH: el.naturalHeight,
        x: rect.x,
        y: rect.y,
        width: rect.width,
        height: rect.height,
        visible:
          rect.width > 0 &&
          rect.height > 0 &&
          rect.bottom > 0 &&
          rect.top < window.innerHeight &&
          rect.right > 0 &&
          rect.left < window.innerWidth,
      };
    });
  });
}

async function swipeMidCarousel(page, viewport) {
  const scroller = page.locator('[aria-label="Aktionen"]');
  const box = await scroller.boundingBox();
  if (!box) throw new Error("Scroller not found");
  const startX = box.x + box.width * 0.78;
  const endX = box.x + box.width * 0.22;
  const y = box.y + box.height * 0.5;

  const client = await page.context().newCDPSession(page);
  await client.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: startX, y, radiusX: 1, radiusY: 1 }],
  });
  const steps = 12;
  for (let i = 1; i <= steps; i++) {
    const x = startX + ((endX - startX) * i) / steps;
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
  await page.waitForTimeout(200);
}

async function verifyViewport(browser, vp, count) {
  const context = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    hasTouch: vp.touch,
    isMobile: vp.touch,
    deviceScaleFactor: vp.touch ? 2 : 1,
  });
  const page = await context.newPage();
  await page.goto(`${baseUrl}/promo-modal-test?count=${count}`, {
    waitUntil: "networkidle",
  });
  await waitForModal(page);

  const settledShot = path.join(
    outDir,
    `after-${vp.name}-count${count}-settled.png`,
  );
  await page.screenshot({ path: settledShot, fullPage: false });

  let images = await readVisibleImages(page);
  for (const img of images) {
    if (img.visible && img.naturalW > 0) {
      assertAspect(
        img,
        img.naturalW,
        img.naturalH,
        `${vp.name} count${count} settled`,
      );
    }
  }

  if (count >= 2 && vp.touch) {
    await swipeMidCarousel(page, vp);
    const midShot = path.join(
      outDir,
      `after-${vp.name}-count${count}-mid-swipe.png`,
    );
    await page.screenshot({ path: midShot, fullPage: false });
    images = await readVisibleImages(page);
    for (const img of images) {
      if (img.width > 8 && img.naturalW > 0) {
        const inView =
          img.x < vp.width &&
          img.x + img.width > 0 &&
          img.y < vp.height &&
          img.y + img.height > 0;
        if (inView) {
          assertAspect(
            img,
            img.naturalW,
            img.naturalH,
            `${vp.name} count${count} mid-swipe`,
          );
        }
      }
    }
  }

  await context.close();
  console.log(`OK ${vp.name} count=${count}`);
}

async function main() {
  const browser = await chromium.launch();
  try {
    for (const count of promoCounts) {
      for (const vp of viewports) {
        await verifyViewport(browser, vp, count);
      }
    }
    console.log(`Screenshots written to ${outDir}`);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});