import assert from "node:assert/strict";
import test from "node:test";
import {
  STAR_PARALLAX_PX,
  createStarfield,
  starCountForViewport,
  starCountForWidth,
} from "@/lib/public/starfield";

test("starCountForViewport caps by viewport and scales with area", () => {
  assert.equal(starCountForViewport(390, 844), Math.floor((390 * 844) / 6800));
  assert.equal(starCountForViewport(1440, 900), Math.floor((1440 * 900) / 6800));
  assert.equal(starCountForViewport(2000, 2000), 210);
});

test("starCountForWidth remains a compatible helper", () => {
  assert.ok(starCountForWidth(1440) > starCountForWidth(390));
});

test("createStarfield returns the requested number of stars with depth and colors", () => {
  const stars = createStarfield(1200, 800, 100);
  assert.equal(stars.length, 100);
  assert.ok(stars.every((s) => s.radius >= 0.7 && s.radius <= 2.25));
  assert.ok(stars.every((s) => s.depth >= 0.1 && s.depth <= 1));
  assert.ok(stars.every((s) => s.color === "cream" || s.color === "gold"));
  assert.equal(STAR_PARALLAX_PX, 58);
});