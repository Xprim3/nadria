import assert from "node:assert/strict";
import test from "node:test";
import { createStarfield, starCountForWidth } from "@/lib/public/starfield";

test("starCountForWidth scales down on smaller viewports", () => {
  assert.ok(starCountForWidth(390) < starCountForWidth(768));
  assert.ok(starCountForWidth(768) < starCountForWidth(1440));
});

test("createStarfield returns the requested number of stars", () => {
  const stars = createStarfield(1200, 800, 100);
  assert.equal(stars.length, 100);
  assert.ok(stars.every((s) => s.radius > 0 && s.baseAlpha > 0));
});