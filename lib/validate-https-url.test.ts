import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  isSafeHttpsUrlForRender,
  normalizeHttpsUrlOrNull,
} from "@/lib/validate-https-url";

describe("normalizeHttpsUrlOrNull", () => {
  it("accepts https URLs", () => {
    assert.equal(
      normalizeHttpsUrlOrNull("https://example.com/path"),
      "https://example.com/path",
    );
  });

  it("rejects http and javascript", () => {
    assert.throws(() => normalizeHttpsUrlOrNull("http://example.com"));
    assert.throws(() => normalizeHttpsUrlOrNull("javascript:alert(1)"));
  });

  it("returns null for empty", () => {
    assert.equal(normalizeHttpsUrlOrNull(""), null);
    assert.equal(normalizeHttpsUrlOrNull(null), null);
  });
});

describe("isSafeHttpsUrlForRender", () => {
  it("matches normalize rules for render", () => {
    assert.equal(isSafeHttpsUrlForRender("https://instagram.com/x"), true);
    assert.equal(isSafeHttpsUrlForRender("http://bad.com"), false);
  });
});