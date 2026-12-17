import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isAdminLoginPath, resolveAdminAuthFailure } from "./middleware";

describe("resolveAdminAuthFailure", () => {
  it("redirects protected admin routes", () => {
    assert.equal(resolveAdminAuthFailure("/admin/menu"), "redirect");
    assert.equal(resolveAdminAuthFailure("/admin"), "redirect");
  });

  it("allows login page", () => {
    assert.equal(resolveAdminAuthFailure("/admin/login"), "allow");
  });

  it("allows public routes", () => {
    assert.equal(resolveAdminAuthFailure("/"), "allow");
    assert.equal(resolveAdminAuthFailure("/agb"), "allow");
  });
});

describe("isAdminLoginPath", () => {
  it("matches login paths", () => {
    assert.equal(isAdminLoginPath("/admin/login"), true);
    assert.equal(isAdminLoginPath("/admin/menu"), false);
  });
});