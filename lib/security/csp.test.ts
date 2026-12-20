import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildContentSecurityPolicy } from "@/lib/security/csp";

describe("buildContentSecurityPolicy", () => {
  it("allows Google Maps embed origins in frame-src", () => {
    const csp = buildContentSecurityPolicy({
      nonce: "abc123",
      env: { NODE_ENV: "production" },
    });
    assert.match(
      csp,
      /frame-src https:\/\/www\.google\.com https:\/\/maps\.google\.com/,
    );
    assert.doesNotMatch(csp, /frame-src 'none'/);
  });

  it("keeps frame-ancestors locked down", () => {
    const csp = buildContentSecurityPolicy({
      nonce: "abc123",
      env: { NODE_ENV: "production" },
    });
    assert.match(csp, /frame-ancestors 'none'/);
  });

  it("keeps object-src disabled", () => {
    const csp = buildContentSecurityPolicy({
      nonce: "abc123",
      env: { NODE_ENV: "production" },
    });
    assert.match(csp, /object-src 'none'/);
  });

  it("allows eval in development when using a nonce", () => {
    const csp = buildContentSecurityPolicy({
      nonce: "devnonce",
      env: { NODE_ENV: "development" },
    });
    assert.match(csp, /script-src[^;]*'unsafe-eval'/);
    assert.doesNotMatch(csp, /script-src[^;]*'unsafe-inline'/);
  });

  it("omits unsafe-inline from production script-src when a nonce is set", () => {
    const csp = buildContentSecurityPolicy({
      nonce: "prodnonce",
      env: { NODE_ENV: "production" },
    });
    assert.match(csp, /'nonce-prodnonce'/);
    assert.match(csp, /'strict-dynamic'/);
    assert.doesNotMatch(csp, /script-src[^;]*'unsafe-inline'/);
    assert.equal(csp.includes("unsafe-eval"), false);
  });

  it("allows inline scripts in development without a nonce", () => {
    const csp = buildContentSecurityPolicy({ NODE_ENV: "development" });
    assert.match(csp, /script-src[^;]*'unsafe-inline'/);
    assert.match(csp, /script-src[^;]*'unsafe-eval'/);
  });

  it("allows PayPal SDK hosts in script, connect, frame, and img directives", () => {
    const csp = buildContentSecurityPolicy({
      nonce: "pp",
      env: { NODE_ENV: "production" },
    });
    assert.match(csp, /script-src[^;]*https:\/\/www\.paypal\.com/);
    assert.match(csp, /connect-src[^;]*https:\/\/\*\.paypal\.com/);
    assert.match(csp, /frame-src[^;]*https:\/\/\*\.paypalobjects\.com/);
    assert.match(csp, /img-src[^;]*https:\/\/www\.paypal\.com/);
  });

  it("keeps unsafe-inline on style-src for Tailwind and component styles", () => {
    const csp = buildContentSecurityPolicy({
      nonce: "s",
      env: { NODE_ENV: "production" },
    });
    assert.match(csp, /style-src 'self' 'unsafe-inline'/);
  });
});