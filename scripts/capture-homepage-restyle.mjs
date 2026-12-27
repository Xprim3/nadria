import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:3000";
const OUT_DIR = process.env.OUT_DIR ?? "/opt/cursor/artifacts/homepage-restyle";
const WIDTHS = [390, 768, 1440];

/** @type {{ id: string; file: string }[]} */
const SECTIONS = [
  { id: "top", file: "hero" },
  { id: "teller", file: "section-teller" },
  { id: "kategorien", file: "section-kategorien" },
  { id: "klassiker", file: "section-klassiker" },
  { id: "reservations", file: "section-reservations" },
  { id: "contact", file: "map" },
];

async function scrollToSection(page, id) {
  await page.evaluate((sectionId) => {
    const target =
      sectionId === "top"
        ? document.getElementById("top") ?? document.body
        : document.getElementById(sectionId);
    if (!target) return;
    const header = document.querySelector("header");
    const offset = (header?.getBoundingClientRect().height ?? 72) + 12;
    const top =
      target.getBoundingClientRect().top + window.scrollY - (sectionId === "top" ? 0 : offset);
    window.scrollTo({ top: Math.max(0, top), behavior: "instant" });
  }, id);
}

async function dismissOverlays(page) {
  const close = page.getByRole("button", { name: /schließen|close/i });
  if (await close.count()) {
    await close.first().click({ timeout: 2000 }).catch(() => {});
  }
}

async function waitForLazyMedia(page) {
  try {
    await page.evaluate(async () => {
      const imgs = [...document.querySelectorAll("img")];
      await Promise.race([
        Promise.all(
          imgs.map(
            (img) =>
              new Promise((resolve) => {
                if (img.complete && img.naturalWidth > 0) {
                  resolve();
                  return;
                }
                const done = () => resolve();
                img.addEventListener("load", done, { once: true });
                img.addEventListener("error", done, { once: true });
              }),
          ),
        ),
        new Promise((resolve) => setTimeout(resolve, 8000)),
      ]);
    });
  } catch {
    await page.waitForTimeout(1200);
  }
  await page
    .waitForFunction(
      () => {
        const iframe = document.querySelector("#contact iframe");
        return !iframe || iframe.getBoundingClientRect().height > 100;
      },
      { timeout: 20000 },
    )
    .catch(() => {});
  await page.waitForTimeout(400);
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const browser = await chromium.launch();

  for (const width of WIDTHS) {
    const height = width === 390 ? 844 : 900;
    const context = await browser.newContext({ reducedMotion: "no-preference" });
    const page = await context.newPage();
    await page.setViewportSize({ width, height });
    await page.goto(`${BASE}/homepage-lab`, { waitUntil: "domcontentloaded", timeout: 120000 });
    await page.waitForLoadState("networkidle", { timeout: 60000 }).catch(() => {});
    await dismissOverlays(page);
    await waitForLazyMedia(page);

    await page.evaluate(async () => {
      const el = document.querySelector("video.hero-interior-bg");
      if (el instanceof HTMLVideoElement) {
        try {
          await el.play();
        } catch {
          /* autoplay may wait for data; attributes still match production */
        }
      }
    });
    await page.waitForTimeout(400);
    const heroVideoOk = await page.evaluate(() => {
      const el = document.querySelector("video.hero-interior-bg");
      if (!el || !(el instanceof HTMLVideoElement)) return null;
      return { paused: el.paused, muted: el.muted, loop: el.loop, readyState: el.readyState };
    });
    if (heroVideoOk && (heroVideoOk.paused || !heroVideoOk.muted || !heroVideoOk.loop)) {
      console.warn(`Hero video state at ${width}px:`, heroVideoOk);
    }

    for (const { id, file } of SECTIONS) {
      const locator =
        id === "top"
          ? page.locator("#top")
          : id === "reservations"
            ? page.locator("#reservations")
            : page.locator(`#${id}`);
      if ((await locator.count()) === 0) continue;
      await scrollToSection(page, id);
      await waitForLazyMedia(page);
      await locator.screenshot({ path: path.join(OUT_DIR, `${file}-${width}.png`) });
    }

    await context.close();
  }

  await browser.close();
  console.log(`Saved screenshots to ${OUT_DIR}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});