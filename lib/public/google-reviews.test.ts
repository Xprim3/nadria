import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  DEFAULT_GOOGLE_LISTING_URL,
  DEFAULT_GOOGLE_WRITE_REVIEW_URL,
  DEFAULT_GOOGLE_RATING,
  DEFAULT_GOOGLE_REVIEW_COUNT,
  formatGermanRating,
  formatGoogleGuestRatedLineDe,
  formatGoogleReviewAttributionDe,
  formatGoogleReviewBasisLabelDe,
  formatGoogleReviewCountLabelDe,
  formatGuestbookSharedCountLine,
  formatReviewPanelFooterLine,
  parseAdminGoogleRating,
  parseAdminGoogleReviewCount,
  resolveGoogleListingUrl,
  resolveGoogleReviewSummary,
  resolveGoogleWriteReviewUrl,
  reviewsGridClassName,
} from "./google-reviews";

describe("formatGermanRating", () => {
  it("formats with a German decimal comma", () => {
    assert.equal(formatGermanRating(4.8), "4,8");
    assert.equal(formatGermanRating(5), "5,0");
  });
});

describe("formatGoogleReviewCountLabelDe", () => {
  it("uses singular for one review", () => {
    assert.equal(formatGoogleReviewCountLabelDe(1), "1 Bewertung auf Google");
  });

  it("formats plural counts in German locale", () => {
    assert.equal(
      formatGoogleReviewCountLabelDe(376),
      "376 Bewertungen auf Google",
    );
  });
});

describe("formatGoogleReviewBasisLabelDe", () => {
  it("formats plural basis copy", () => {
    assert.equal(
      formatGoogleReviewBasisLabelDe(376),
      "Basierend auf 376 Google-Bewertungen",
    );
  });
});

describe("formatGoogleGuestRatedLineDe", () => {
  it("formats the centered guest-count line", () => {
    assert.equal(
      formatGoogleGuestRatedLineDe(376),
      "Bewertet von 376 Gästen auf Google",
    );
    assert.equal(formatGoogleGuestRatedLineDe(1), "Bewertet von 1 Gast auf Google");
  });
});

describe("formatGoogleReviewAttributionDe", () => {
  it("uppercases the reviewer for the gold attribution line", () => {
    assert.equal(
      formatGoogleReviewAttributionDe("Steffen Engler"),
      "STEFFEN ENGLER · GOOGLE-BEWERTUNG",
    );
  });
});

describe("formatGuestbookSharedCountLine", () => {
  it("uses exact count without Ueber prefix", () => {
    assert.equal(
      formatGuestbookSharedCountLine(376, "Pizzeria Adria"),
      "376 Gäste haben ihre Erfahrung bei Pizzeria Adria bereits auf Google geteilt.",
    );
    assert.equal(
      formatGuestbookSharedCountLine(1, "Pizzeria Adria"),
      "1 Gast hat seine Erfahrung bei Pizzeria Adria bereits auf Google geteilt.",
    );
  });
});

describe("formatReviewPanelFooterLine", () => {
  it("falls back to known Adria address parts", () => {
    assert.equal(
      formatReviewPanelFooterLine({
        name: "Pizzeria Adria",
        address_line: null,
        city: null,
      }),
      "Pizzeria Adria · Koblenzer Str. 1F, Trier",
    );
  });
});

describe("resolveGoogleReviewSummary fallbacks", () => {
  it("defaults rating, count, and listing URL", () => {
    const summary = resolveGoogleReviewSummary({});
    assert.equal(summary.rating, DEFAULT_GOOGLE_RATING);
    assert.equal(summary.ratingLabelDe, "4,8");
    assert.equal(summary.reviewCount, DEFAULT_GOOGLE_REVIEW_COUNT);
    assert.equal(summary.listingUrl, DEFAULT_GOOGLE_LISTING_URL);
    assert.equal(summary.writeReviewUrl, DEFAULT_GOOGLE_WRITE_REVIEW_URL);
  });

  it("skips embed maps URLs for the listing link", () => {
    const listing = resolveGoogleListingUrl({
      maps_url: "https://www.google.com/maps/embed?pb=abc",
    });
    assert.equal(listing, DEFAULT_GOOGLE_LISTING_URL);
  });

  it("prefers explicit listing URL over maps URL", () => {
    const listing = resolveGoogleListingUrl({
      google_listing_url: "https://maps.app.goo.gl/custom",
      maps_url: "https://www.google.com/maps/place/foo",
    });
    assert.equal(listing, "https://maps.app.goo.gl/custom");
  });

  it("write review URL defaults to direct Google writereview page", () => {
    assert.equal(
      resolveGoogleWriteReviewUrl({}),
      DEFAULT_GOOGLE_WRITE_REVIEW_URL,
    );
    assert.equal(
      resolveGoogleWriteReviewUrl({
        google_write_review_url: "https://g.page/r/foo/review",
      }),
      "https://g.page/r/foo/review",
    );
  });
});

describe("parseAdminGoogleRating", () => {
  it("accepts comma decimals", () => {
    assert.equal(parseAdminGoogleRating("4,8"), 4.8);
  });

  it("rejects out-of-range values", () => {
    assert.throws(() => parseAdminGoogleRating("6"), /between 0 and 5/);
  });
});

describe("parseAdminGoogleReviewCount", () => {
  it("accepts plain integers", () => {
    assert.equal(parseAdminGoogleReviewCount("376"), 376);
  });

  it("rejects negative counts", () => {
    assert.throws(() => parseAdminGoogleReviewCount("-1"), /non-negative/);
  });
});

describe("reviewsGridClassName", () => {
  it("returns responsive grids for 1, 2, and 3+ reviews", () => {
    assert.equal(reviewsGridClassName(0), "");
    assert.match(reviewsGridClassName(1), /grid/);
    assert.match(reviewsGridClassName(2), /sm:grid-cols-2/);
    assert.match(reviewsGridClassName(5), /lg:grid-cols-3/);
  });
});