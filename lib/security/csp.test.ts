import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildContentSecurityPolicy } from "@/lib/security/csp";

describe("buildContentSecurityPolicy", () => {
  it("allows Google Maps embed origins in frame-src", () => {
    const csp = buildContentSecurityPolicy();
    assert.match(csp, /frame-src https:\/\/www\.google\.com https:\/\/maps\.google\.com/);
    assert.doesNotMatch(csp, /frame-src 'none'/);
  });

  it("keeps frame-ancestors locked down", () => {
    const csp = buildContentSecurityPolicy();
    assert.match(csp, /frame-ancestors 'none'/);
  });

  it("keeps object-src disabled", () => {
    const csp = buildContentSecurityPolicy();
    assert.match(csp, /object-src 'none'/);
  });
});