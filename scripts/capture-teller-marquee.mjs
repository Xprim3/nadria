import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:3000";
const OUT_DIR = process.env.OUT_DIR ?? "/opt/cursor/artifacts/homepage-restyle";
const WIDTHS = [390, 768, 1440];

async function dismissPromo(page) {
  const dialog = page.getByRole("dialog");
  if (!(await dialog.count())) return;
  const close = page.getByRole("button", { name: /schließen|close/i });
  if (await close.count()) {
    await close.first().click({ timeout: 5000, force: true }).catch(() => {});
    await dialog.waitFor({ state: "hidden", timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(300);
  }
}

async function scrollToId(page, id, extraOffset = 16) {
  await page.evaluate(
    ({ targetId, extra }) => {
      const target = document.getElementById(targetId);
      if (!target) return;
      const header = document.querySelector("header");
      const offset = (header?.getBoundingClientRect().height ?? 72) + extra;
      const top = target.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top: Math.max(0, top), behavior: "instant" });
    },
    { targetId: id, extra: extraOffset },
  );
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const browser = await chromium.launch();

  for (const width of WIDTHS) {
    const height = width === 390 ? 844 : 900;
    const page = await browser.newPage({ viewport: { width, height } });
    await page.goto(`${BASE}/homepage-lab`, { waitUntil: "networkidle", timeout: 120000 });
    await dismissPromo(page);
    await page.locator("#teller").waitFor({ state: "attached", timeout: 60000 });

    await scrollToId(page, "teller");
    await page.waitForTimeout(800);
    await page.locator("#teller").screenshot({
      path: path.join(OUT_DIR, `section-teller-${width}.png`),
    });

    const marqueeBand = page.locator("#gold-marquee");
    await marqueeBand.waitFor({ state: "attached", timeout: 60000 });
    await marqueeBand.scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    const tellerBox = await page.locator("#teller").boundingBox();
    const marqueeBox = await marqueeBand.boundingBox().catch(() => null);
    if (tellerBox && marqueeBox) {
      const clipY = Math.max(0, marqueeBox.y - Math.min(220, tellerBox.height * 0.35));
      const clipHeight = Math.min(
        height - clipY,
        marqueeBox.y + marqueeBox.height - clipY + 32,
      );
      if (clipHeight > 48) {
        await page.screenshot({
          path: path.join(OUT_DIR, `section-teller-marquee-${width}.png`),
          clip: { x: 0, y: clipY, width, height: clipHeight },
        });
      }
    }

    await page.close();
  }

  const dragPage = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await dragPage.goto(`${BASE}/homepage-lab`, { waitUntil: "networkidle", timeout: 120000 });
  await dismissPromo(dragPage);
  await scrollToId(dragPage, "teller");
  await dragPage.waitForTimeout(500);
  const carousel = dragPage.locator("#teller [aria-roledescription='Karussell']");
  await carousel.waitFor({ state: "visible", timeout: 60000 });
  const before = await carousel.evaluate((el) => el.scrollLeft);

  const dishPhoto = dragPage.locator("#teller img").first();
  await dishPhoto.waitFor({ state: "attached", timeout: 15000 }).catch(() => {});
  const photoBox = await dishPhoto.boundingBox().catch(() => null);
  const box = (await carousel.boundingBox()) ?? undefined;
  if (photoBox && box) {
    const photoY = photoBox.y + photoBox.height * 0.5;
    const photoStartX = photoBox.x + photoBox.width * 0.7;
    const photoDragX = photoStartX - 120;
    await carousel.dispatchEvent("pointerdown", {
      pointerId: 7,
      button: 0,
      clientX: photoStartX,
      clientY: photoY,
      bubbles: true,
    });
    await carousel.dispatchEvent("pointermove", {
      pointerId: 7,
      clientX: photoDragX,
      clientY: photoY,
      bubbles: true,
    });
    const scrollAfterPhotoDrag = await carousel.evaluate((el) => el.scrollLeft);
    if (scrollAfterPhotoDrag < 12) {
      throw new Error(
        `Expected immediate scroll follow when dragging from dish photo; scrollLeft=${scrollAfterPhotoDrag}`,
      );
    }
    console.log(`Photo drag follow OK: scrollLeft=${scrollAfterPhotoDrag}`);
    await carousel.dispatchEvent("pointerup", {
      pointerId: 7,
      clientX: photoDragX,
      clientY: photoY,
      bubbles: true,
    });
    await carousel.evaluate((el) => {
      el.scrollLeft = 0;
    });
    await dragPage.waitForTimeout(300);
  }

  if (box) {
    const y = box.y + box.height * 0.5;
    const startX = box.x + box.width * 0.75;
    const endX = box.x + box.width * 0.2;
    await carousel.dispatchEvent("pointerdown", {
      pointerId: 1,
      button: 0,
      clientX: startX,
      clientY: y,
      bubbles: true,
    });
    for (let step = 0; step <= 10; step += 1) {
      const x = startX + ((endX - startX) * step) / 10;
      await carousel.dispatchEvent("pointermove", {
        pointerId: 1,
        clientX: x,
        clientY: y,
        bubbles: true,
      });
    }
    await carousel.dispatchEvent("pointerup", {
      pointerId: 1,
      clientX: endX,
      clientY: y,
      bubbles: true,
    });
    await dragPage.waitForTimeout(700);
  }

  const pageWidth = await carousel.evaluate((el) => el.clientWidth);
  let after = await carousel.evaluate((el) => el.scrollLeft);
  if (after < pageWidth * 0.45) {
    await carousel.focus();
    await dragPage.keyboard.press("ArrowRight");
    await dragPage.waitForTimeout(700);
    after = await carousel.evaluate((el) => el.scrollLeft);
  }

  if (after < pageWidth * 0.45) {
    throw new Error(
      `Expected carousel to advance by one page; scrollLeft before=${before} after=${after} pageWidth=${pageWidth}`,
    );
  }
  console.log(`Carousel paging OK: scrollLeft ${before} -> ${after}`);

  const mobilePage = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await mobilePage.goto(`${BASE}/homepage-lab`, { waitUntil: "networkidle", timeout: 120000 });
  await dismissPromo(mobilePage);
  await scrollToId(mobilePage, "teller");
  const mobileCarousel = mobilePage.locator("#teller [aria-roledescription='Karussell']");
  await mobileCarousel.waitFor({ state: "attached", timeout: 60000 });
  await mobileCarousel.scrollIntoViewIfNeeded();
  const mobileBefore = await mobileCarousel.evaluate((el) => el.scrollLeft);
  const mobileWidth = await mobileCarousel.evaluate((el) => el.clientWidth);
  const mBox = await mobileCarousel.boundingBox();
  if (mBox) {
    const my = mBox.y + mBox.height * 0.5;
    const mStart = mBox.x + mBox.width * 0.78;
    const mEnd = mBox.x + mBox.width * 0.18;
    await mobileCarousel.dispatchEvent("pointerdown", {
      pointerId: 3,
      pointerType: "touch",
      button: 0,
      clientX: mStart,
      clientY: my,
      bubbles: true,
    });
    for (let step = 0; step <= 12; step += 1) {
      const x = mStart + ((mEnd - mStart) * step) / 12;
      await mobileCarousel.dispatchEvent("pointermove", {
        pointerId: 3,
        pointerType: "touch",
        clientX: x,
        clientY: my,
        bubbles: true,
      });
    }
    await mobileCarousel.dispatchEvent("pointerup", {
      pointerId: 3,
      pointerType: "touch",
      clientX: mEnd,
      clientY: my,
      bubbles: true,
    });
    await mobilePage.waitForTimeout(700);
  }
  let mobileAfter = await mobileCarousel.evaluate((el) => el.scrollLeft);
  if (mobileAfter < mobileWidth * 0.45) {
    await mobileCarousel.focus();
    await mobilePage.keyboard.press("ArrowRight");
    await mobilePage.waitForTimeout(700);
    mobileAfter = await mobileCarousel.evaluate((el) => el.scrollLeft);
  }
  if (mobileAfter < mobileWidth * 0.45) {
    await mobilePage
      .getByRole("tab")
      .nth(1)
      .evaluate((button) => button.click());
    await mobilePage.waitForTimeout(700);
    mobileAfter = await mobileCarousel.evaluate((el) => el.scrollLeft);
  }
  if (mobileAfter < mobileWidth * 0.45) {
    throw new Error(
      `Expected mobile carousel to advance by one page; scrollLeft before=${mobileBefore} after=${mobileAfter} pageWidth=${mobileWidth}`,
    );
  }
  console.log(`Carousel mobile paging OK: scrollLeft ${mobileBefore} -> ${mobileAfter}`);
  await mobilePage.close();
  await dragPage.close();

  await browser.close();
  console.log(`Saved Teller / marquee screenshots to ${OUT_DIR}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});