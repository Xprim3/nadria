import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { runInNewContext } from "node:vm";
import {
  homeScrollRestorationScript,
  isHomeReloadNavigation,
  isIntentionalHomeSectionHash,
} from "./home-scroll-restoration";

describe("home-scroll-restoration", () => {
  it("treats reload as a scroll reset", () => {
    assert.equal(isHomeReloadNavigation("reload"), true);
    assert.equal(isHomeReloadNavigation("navigate"), false);
    assert.equal(isHomeReloadNavigation("back_forward"), false);
    assert.equal(isHomeReloadNavigation(undefined), false);
  });

  it("keeps intentional section hashes and clears hero aliases", () => {
    assert.equal(isIntentionalHomeSectionHash("#teller"), true);
    assert.equal(isIntentionalHomeSectionHash("#gallery"), true);
    assert.equal(isIntentionalHomeSectionHash("#about"), true);
    assert.equal(isIntentionalHomeSectionHash("#top"), false);
    assert.equal(isIntentionalHomeSectionHash("#"), false);
    assert.equal(isIntentionalHomeSectionHash(""), false);
  });

  it("emits a compact inline script that preserves intentional hashes", () => {
    const script = homeScrollRestorationScript();
    assert.match(script, /history\.scrollRestoration="manual"/);
    assert.match(script, /back_forward/);
    assert.match(script, /window\.scrollTo\(\{top:0,left:0,behavior:"instant"\}\)/);
    assert.match(script, /pageshow/);
    assert.match(script, /#top/);
    assert.doesNotMatch(script, /replaceState/);
  });
});

function runScript(type: string, hash = "", interact = false) {
  const listeners: Record<string, (event?: unknown) => void> = {};
  const history = { scrollRestoration: "auto" };
  const window = {
    scrollY: 2081,
    scrollTo({ top }: { top: number }) {
      window.scrollY = top;
    },
    addEventListener(name: string, listener: (event?: unknown) => void) {
      listeners[name] = listener;
    },
  };
  runInNewContext(homeScrollRestorationScript(), {
    window,
    history,
    location: { hash },
    performance: { getEntriesByType: () => [{ type }] },
    setTimeout: (callback: () => void) => callback(),
  });
  const initialRestoration = history.scrollRestoration;
  if (interact) {
    listeners.wheel?.();
    window.scrollY = 500;
  }
  listeners.pageshow?.({ persisted: false });
  return { scrollY: window.scrollY, initialRestoration, finalRestoration: history.scrollRestoration };
}

describe("home-scroll-restoration script", () => {
  it("opens and reloads at the top, then restores native history scrolling", () => {
    for (const type of ["navigate", "reload"]) {
      assert.deepEqual(runScript(type), {
        scrollY: 0,
        initialRestoration: "manual",
        finalRestoration: "auto",
      });
    }
  });

  it("preserves section links and back navigation", () => {
    assert.equal(runScript("navigate", "#teller").scrollY, 2081);
    assert.equal(runScript("reload", "#gallery").scrollY, 2081);
    assert.equal(runScript("back_forward").scrollY, 2081);
    assert.equal(runScript("back_forward").finalRestoration, "auto");
  });

  it("does not override scrolling started by the visitor", () => {
    assert.equal(runScript("reload", "", true).scrollY, 500);
  });
});
