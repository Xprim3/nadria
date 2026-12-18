import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { resolveMenuItemImagePatch } from "@/lib/storage/menu-item-upload";

describe("resolveMenuItemImagePatch", () => {
  const stored = "items/old.webp";

  it("keeps stored path when no file and not clearing", () => {
    assert.equal(
      resolveMenuItemImagePatch({
        storedPath: stored,
        file: null,
        clear: false,
      }),
      "keep",
    );
  });

  it("clears when clear flag is set", () => {
    assert.equal(
      resolveMenuItemImagePatch({
        storedPath: stored,
        file: null,
        clear: true,
      }),
      "clear",
    );
  });

  it("replaces when a new file is provided", () => {
    const file = new File([new Uint8Array([1])], "dish.jpg", {
      type: "image/jpeg",
    });
    assert.equal(
      resolveMenuItemImagePatch({
        storedPath: stored,
        file,
        clear: false,
      }),
      "replace",
    );
  });

  it("clear wins over a pending file selection", () => {
    const file = new File([new Uint8Array([1])], "dish.jpg", {
      type: "image/jpeg",
    });
    assert.equal(
      resolveMenuItemImagePatch({
        storedPath: stored,
        file,
        clear: true,
      }),
      "clear",
    );
  });
});