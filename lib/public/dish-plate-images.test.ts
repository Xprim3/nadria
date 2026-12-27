import assert from "node:assert/strict";
import test from "node:test";
import {
  dishPlateCarouselSrc,
  dishPlateImageUrl,
  dishUsesPlateAsset,
} from "@/lib/public/dish-plate-images";
import type { ShowcaseDish } from "@/lib/public/homepage-showcase";

const gambas: ShowcaseDish = {
  title: "Gambas al Aglio",
  imageUrl: "/images/menu/fish.jpeg",
  category: "Fisch",
  alt: "Gambas al Aglio",
};

test("dishPlateImageUrl resolves known titles to plate PNGs", () => {
  assert.equal(dishPlateImageUrl(gambas), "/images/plates/fish-plate.png");
  assert.equal(dishUsesPlateAsset(gambas), true);
  assert.equal(dishPlateCarouselSrc(gambas), "/images/plates/fish-plate.png");
});

test("dishPlateImageUrl falls back to original photo when no plate exists", () => {
  const unknown: ShowcaseDish = {
    title: "Mystery Dish",
    imageUrl: "/images/menu/unknown.jpg",
    category: "Pizza",
    alt: "Mystery",
  };
  assert.equal(dishPlateImageUrl(unknown), null);
  assert.equal(dishPlateCarouselSrc(unknown), "/images/menu/unknown.jpg");
});