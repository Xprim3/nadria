import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { BRAND_COLORS } from "./brand-tokens";

describe("brand tokens", () => {
  it("exports colors that match app/globals.css definitions", () => {
    const css = readFileSync(
      join(process.cwd(), "app/globals.css"),
      "utf8",
    );
    for (const [key, hex] of Object.entries(BRAND_COLORS)) {
      assert.ok(css.includes(hex), `${key} (${hex}) missing from globals.css`);
    }
  });
});