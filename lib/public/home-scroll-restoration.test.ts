import assert from "node:assert/strict";
import { describe, it } from "node:test";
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
    assert.match(script, /window\.scrollTo\(0,0\)/);
    assert.match(script, /pageshow/);
    assert.match(script, /#top/);
    assert.doesNotMatch(script, /replaceState/);
  });
});
