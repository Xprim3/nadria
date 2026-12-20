import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildContentSecurityPolicy } from "@/lib/security/csp";

describe("buildContentSecurityPolicy", () => {
  it("allows Google Maps embed origins in frame-src", () => {
    const csp = buildContentSecurityPolicy({ NODE_ENV: "production" });
    assert.match(
      csp,
      /frame-src https:\/\/www\.google\.com https:\/\/maps\.google\.com/,
    );
    assert.doesNotMatch(csp, /frame-src 'none'/);
  });

  it("keeps frame-ancestors locked down", () => {
    const csp = buildContentSecurityPolicy({ NODE_ENV: "production" });
    assert.match(csp, /frame-ancestors 'none'/);
  });

  it("keeps object-src disabled", () => {
    const csp = buildContentSecurityPolicy({ NODE_ENV: "production" });
    assert.match(csp, /object-src 'none'/);
  });

  it("allows eval in development for React debug stacks", () => {
    const csp = buildContentSecurityPolicy({ NODE_ENV: "development" });
    assert.match(csp, /script-src[^;]*'unsafe-eval'/);
    assert.match(csp, /script-src[^;]*'unsafe-inline'/);
  });

  it("keeps eval blocked in production", () => {
    const csp = buildContentSecurityPolicy({ NODE_ENV: "production" });
    assert.match(csp, /script-src 'self' 'unsafe-inline'/);
    assert.equal(csp.includes("unsafe-eval"), false);
  });

  it("adds upgrade-insecure-requests in production only", () => {
    const prod = buildContentSecurityPolicy({ NODE_ENV: "production" });
    const dev = buildContentSecurityPolicy({ NODE_ENV: "development" });
    assert.match(prod, /upgrade-insecure-requests/);
    assert.equal(dev.includes("upgrade-insecure-requests"), false);
  });

  it("uses explicit PayPal hosts without wildcards", () => {
    const csp = buildContentSecurityPolicy({
      NODE_ENV: "production",
      PAYPAL_ENV: "live",
    });
    assert.match(csp, /script-src[^;]*https:\/\/www\.paypal\.com/);
    assert.match(csp, /connect-src[^;]*https:\/\/api-m\.paypal\.com/);
    assert.match(csp, /frame-src[^;]*https:\/\/www\.paypalobjects\.com/);
    assert.equal(csp.includes("*.paypal.com"), false);
  });

  it("includes sandbox PayPal hosts when PAYPAL_ENV is not live", () => {
    const csp = buildContentSecurityPolicy({
      NODE_ENV: "production",
      PAYPAL_ENV: "sandbox",
    });
    assert.match(csp, /connect-src[^;]*https:\/\/www\.sandbox\.paypal\.com/);
    assert.match(csp, /connect-src[^;]*https:\/\/api-m\.sandbox\.paypal\.com/);
  });
});