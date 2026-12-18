import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { mapMenuItemRow } from "@/lib/ordering/catalog";

describe("mapMenuItemRow imageUrl", () => {
  const baseRow = {
    id: "a1111111-1111-4111-8111-111111111111",
    category_id: "b2222222-2222-4222-8222-222222222222",
    name: "Margherita",
    description: null,
    price_cents: 850,
    is_available: true,
    item_number: null,
    allergens: null,
    additives: null,
    vat_rate: 7,
    is_pickup_available: true,
    is_delivery_available: true,
  };

  it("maps null image_path to null imageUrl", () => {
    const item = mapMenuItemRow({ ...baseRow, image_path: null }, []);
    assert.equal(item.imageUrl, null);
  });

  it("resolves image_path to a public URL when endpoint is set", () => {
    const previous = process.env.AWS_ENDPOINT_URL_S3;
    process.env.AWS_ENDPOINT_URL_S3 = "https://storage.example.com";
    try {
      const item = mapMenuItemRow(
        { ...baseRow, image_path: "items/photo.webp" },
        [],
      );
      assert.equal(
        item.imageUrl,
        "https://storage.example.com/adria-images/items/photo.webp",
      );
    } finally {
      if (previous === undefined) {
        delete process.env.AWS_ENDPOINT_URL_S3;
      } else {
        process.env.AWS_ENDPOINT_URL_S3 = previous;
      }
    }
  });
});