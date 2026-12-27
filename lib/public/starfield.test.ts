import assert from "node:assert/strict";
import test from "node:test";
import {
  STAR_PARALLAX_PX,
  createStarfield,
  starCountForViewport,
  starCountForWidth,
} from "@/lib/public/starfield";

test("starCountForViewport caps at 180 and scales with area", () => {
  assert.equal(starCountForViewport(390, 844), Math.floor((390 * 844) / 9000));
  assert.equal(starCountForViewport(1440, 900), 144);
  assert.equal(starCountForViewport(2000, 2000), 180);
});

test("starCountForWidth remains a compatible helper", () => {
  assert.ok(starCountForWidth(1440) > starCountForWidth(390));
});

test("createStarfield returns the requested number of stars with depth and colors", () => {
  const stars = createStarfield(1200, 800, 100);
  assert.equal(stars.length, 100);
  assert.ok(stars.every((s) => s.radius >= 0.3 && s.radius <= 1.4));
  assert.ok(stars.every((s) => s.depth >= 0.1 && s.depth <= 1));
  assert.ok(stars.every((s) => s.color === "cream" || s.color === "gold"));
  assert.equal(STAR_PARALLAX_PX, 26);
});