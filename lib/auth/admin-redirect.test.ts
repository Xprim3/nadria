import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { sanitizeAdminRedirect } from "@/lib/auth/admin-redirect";

describe("sanitizeAdminRedirect", () => {
  it("allows /admin paths", () => {
    assert.equal(sanitizeAdminRedirect(null), "/admin");
    assert.equal(sanitizeAdminRedirect("/admin/pos"), "/admin/pos");
    assert.equal(sanitizeAdminRedirect("/admin/menu"), "/admin/menu");
  });

  it("blocks open redirects", () => {
    assert.equal(sanitizeAdminRedirect("//evil.com"), "/admin");
    assert.equal(sanitizeAdminRedirect("/admin\\evil"), "/admin");
    assert.equal(sanitizeAdminRedirect("https://evil.com"), "/admin");
    assert.equal(sanitizeAdminRedirect("/admin/login?x=1"), "/admin");
  });
});