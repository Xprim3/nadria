import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { validateImageUpload, validatePdfUpload } from "@/lib/storage/validate-upload";

function fileFromBytes(bytes: Uint8Array, name: string, type: string) {
  return new File([Buffer.from(bytes)], name, { type });
}

describe("validateImageUpload", () => {
  it("accepts JPEG magic bytes", async () => {
    const bytes = new Uint8Array([0xff, 0xd8, 0xff, 0x00, 0x10]);
    const result = await validateImageUpload(fileFromBytes(bytes, "a.jpg", "image/jpeg"));
    assert.equal(result.ext, "jpg");
    assert.equal(result.contentType, "image/jpeg");
  });

  it("accepts PNG magic bytes", async () => {
    const bytes = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00,
    ]);
    const result = await validateImageUpload(fileFromBytes(bytes, "a.png", "image/png"));
    assert.equal(result.ext, "png");
  });

  it("rejects SVG/HTML payloads", async () => {
    const svg = new TextEncoder().encode('<svg onload="alert(1)"></svg>');
    await assert.rejects(() =>
      validateImageUpload(fileFromBytes(svg, "evil.svg", "image/svg+xml")),
    );
  });
});

describe("validatePdfUpload", () => {
  it("accepts PDF header", async () => {
    const bytes = new TextEncoder().encode("%PDF-1.7 dummy");
    const result = await validatePdfUpload(
      fileFromBytes(bytes, "menu.pdf", "application/pdf"),
    );
    assert.equal(result.contentType, "application/pdf");
  });

  it("rejects non-PDF", async () => {
    const bytes = new TextEncoder().encode("not a pdf");
    await assert.rejects(() =>
      validatePdfUpload(fileFromBytes(bytes, "x.pdf", "application/pdf")),
    );
  });
});