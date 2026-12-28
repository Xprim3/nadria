// Isolated React regression test. No restaurant data or network requests.
import assert from "node:assert/strict";
import { build } from "esbuild";
import { chromium } from "playwright";

const { outputFiles } = await build({
  bundle: true,
  write: false,
  define: { "process.env.NODE_ENV": '"production"' },
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      import { createElement, useState } from "react";
      import { createRoot } from "react-dom/client";
      import { useIntervalWhenVisible } from "./lib/admin/use-interval-when-visible";
      window.calls = [];
      window.delay = 200;
      window.hiddenTab = false;
      Object.defineProperty(document, 'hidden', {get: () => window.hiddenTab});
      Object.defineProperty(document, 'visibilityState', {get: () => window.hiddenTab ? 'hidden' : 'visible'});
      function Test() {
        const [revision, setRevision] = useState(0);
        useIntervalWhenVisible(async () => {
          window.calls.push(revision);
          await new Promise(resolve => setTimeout(resolve, window.delay));
          setRevision(n => n + 1);
        }, 10000, { refreshOnFocus: true });
        return createElement("div", null, revision);
      }
      window.root = createRoot(document.body);
      window.root.render(createElement(Test));
    `,
  },
});
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  const page = await browser.newPage();
  const calls = () => page.evaluate(() => window.calls);
  await page.addScriptTag({ content: outputFiles[0].text });
  await page.waitForTimeout(3000);
  assert.deepEqual(await calls(), [0], "a response must not trigger another poll");
  console.log("Requests after three seconds:", (await calls()).length);
  await page.clock.install();
  const visibility = (hidden) => page.evaluate(value => {
    window.hiddenTab = value;
    document.dispatchEvent(new Event("visibilitychange"));
    if (!value) window.dispatchEvent(new Event("focus"));
  }, hidden);
  await visibility(true);
  await page.clock.runFor(30000);
  assert.deepEqual(await calls(), [0]);
  await page.evaluate(() => { window.delay = 15000; });
  await visibility(false);
  await page.clock.runFor(11000);
  assert.deepEqual(await calls(), [0, 1], "coalesce focus, restore and overlapping ticks");
  await page.clock.runFor(10000);
  assert.equal((await calls()).length, 3, "resume on next scheduled tick");
  await page.evaluate(() => window.root.unmount());
  await page.clock.runFor(30000);
  assert.equal((await calls()).length, 3);
  console.log("Hidden tabs, focus, slow responses and unmount passed");
} finally {
  await browser.close();
}
