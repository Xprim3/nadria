import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  homeScrollRestorationScript,
  isHomeReloadNavigation,
} from "./home-scroll-restoration";

describe("home-scroll-restoration", () => {
  it("treats reload as a scroll reset", () => {
    assert.equal(isHomeReloadNavigation("reload"), true);
    assert.equal(isHomeReloadNavigation("navigate"), false);
    assert.equal(isHomeReloadNavigation("back_forward"), false);
    assert.equal(isHomeReloadNavigation(undefined), false);
  });

  it("emits a compact inline script", () => {
    const script = homeScrollRestorationScript();
    assert.match(script, /history\.scrollRestoration="manual"/);
    assert.match(script, /type!=="reload"/);
    assert.match(script, /window\.scrollTo\(0,0\)/);
    assert.match(script, /pageshow/);
  });
});