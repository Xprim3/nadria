import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { formatCartArticleCount } from "@/lib/ordering/cart-article-label";

describe("formatCartArticleCount", () => {
  it("singular", () => {
    assert.equal(formatCartArticleCount(1), "1 Artikel");
  });

  it("plural", () => {
    assert.equal(formatCartArticleCount(2), "2 Artikel");
    assert.equal(formatCartArticleCount(0), "0 Artikel");
  });
});