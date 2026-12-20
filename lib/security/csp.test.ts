import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildContentSecurityPolicy } from "@/lib/security/csp";

describe("buildContentSecurityPolicy", () => {
  it("allows eval in development for React debug stacks", () => {
    const csp = buildContentSecurityPolicy({ NODE_ENV: "development" });
    assert.match(csp, /script-src 'self' 'unsafe-inline' 'unsafe-eval'/);
  });

  it("keeps eval blocked in production", () => {
    const csp = buildContentSecurityPolicy({ NODE_ENV: "production" });
    assert.match(csp, /script-src 'self' 'unsafe-inline'/);
    assert.equal(csp.includes("unsafe-eval"), false);
  });
});
