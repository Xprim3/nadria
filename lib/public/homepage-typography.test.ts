import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  heroScriptClass,
  publicCtaWineClass,
  sectionSurfaceClass,
  sectionTitleSizeClass,
} from "../../components/public/ui/styles";

describe("homepage typography styles", () => {
  it("uses theme text utilities instead of arbitrary section clamps", () => {
    for (const cls of Object.values(sectionTitleSizeClass)) {
      assert.match(cls, /text-(section|promo)/);
      assert.doesNotMatch(cls, /text-\[clamp/);
    }
  });

  it("uses brand wine tokens on primary CTAs", () => {
    assert.match(publicCtaWineClass, /bg-brand-wine/);
    assert.match(publicCtaWineClass, /hover:bg-brand-wine-hover/);
    assert.doesNotMatch(publicCtaWineClass, /#8f0f14/);
  });

  it("uses surface-cream token on light homepage sections", () => {
    assert.match(sectionSurfaceClass.cream, /bg-public-cream-surface/);
    assert.match(heroScriptClass, /text-hero-script/);
  });
});