import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  ADRIA_GOOGLE_REVIEW_SOURCE_URL,
  ADRIA_VERIFIED_GOOGLE_REVIEWS,
  resolvePublicReviews,
} from "./adria-google-reviews";

describe("ADRIA_VERIFIED_GOOGLE_REVIEWS", () => {
  it("contains only non-empty real Google review fields", () => {
    assert.ok(ADRIA_VERIFIED_GOOGLE_REVIEWS.length >= 3);
    assert.match(ADRIA_GOOGLE_REVIEW_SOURCE_URL, /^https:\/\//);
    for (const review of ADRIA_VERIFIED_GOOGLE_REVIEWS) {
      assert.ok(review.id);
      assert.ok(review.name.trim().length > 0);
      assert.ok(review.quote.trim().length > 40);
      assert.equal(review.detail, "Google-Bewertung");
      assert.equal(review.is_active, true);
    }
  });

  it("does not include the reference restaurant's fake English copy", () => {
    const blob = ADRIA_VERIFIED_GOOGLE_REVIEWS.map((r) => r.quote + r.name).join(
      " ",
    );
    assert.doesNotMatch(blob, /Paul & Loraine|Paul Davis|Indian food|410/i);
  });
});

describe("resolvePublicReviews", () => {
  it("falls back to verified Google reviews when the database has no active rows", () => {
    const resolved = resolvePublicReviews([]);
    assert.equal(resolved.length, ADRIA_VERIFIED_GOOGLE_REVIEWS.length);
    assert.equal(resolved[0]?.name, ADRIA_VERIFIED_GOOGLE_REVIEWS[0]?.name);
  });

  it("prefers active database rows when present", () => {
    const dbRow = {
      id: "db-1",
      quote: "DB quote that should win.",
      name: "DB Guest",
      detail: "Google-Bewertung",
      is_active: true,
      sort_order: 1,
    };
    const resolved = resolvePublicReviews([
      dbRow,
      {
        id: "db-hidden",
        quote: "Hidden",
        name: "Hidden",
        detail: null,
        is_active: false,
        sort_order: 2,
      },
    ]);
    assert.deepEqual(resolved, [dbRow]);
  });
});
