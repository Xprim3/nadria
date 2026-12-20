import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { selectReviewsEditorialPhotos } from "./reviews-editorial";

describe("selectReviewsEditorialPhotos", () => {
  it("prefers gallery images when available", () => {
    const gallery = [
      { imageUrl: "https://cdn.example/a.jpg", caption: "Pizza" },
      { imageUrl: "https://cdn.example/b.jpg", caption: "Gastraum" },
    ];
    const result = selectReviewsEditorialPhotos(gallery, null, null);
    assert.equal(result.primary.src, "https://cdn.example/b.jpg");
    assert.equal(result.secondary?.src, "https://cdn.example/a.jpg");
  });

  it("falls back to local about images when gallery is empty", () => {
    const result = selectReviewsEditorialPhotos([], null, null);
    assert.equal(result.primary.src, "/images/about5.jpeg");
    assert.equal(result.secondary?.src, "/images/about6.jpeg");
  });

  it("uses about uploads when gallery is missing", () => {
    const result = selectReviewsEditorialPhotos(
      [],
      "https://cdn.example/about.jpg",
      "https://cdn.example/detail.jpg",
    );
    assert.equal(result.primary.src, "https://cdn.example/about.jpg");
    assert.equal(result.secondary?.src, "https://cdn.example/detail.jpg");
  });
});