import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isAuthProxyPathAllowed } from "@/lib/auth/auth-proxy";

describe("isAuthProxyPathAllowed", () => {
  it("allows session endpoints but blocks direct email sign-in", () => {
    assert.equal(isAuthProxyPathAllowed("sign-in/email", "POST"), false);
    assert.equal(isAuthProxyPathAllowed("get-session", "GET"), true);
    assert.equal(isAuthProxyPathAllowed("sign-out", "POST"), true);
  });

  it("blocks sign-up and social flows", () => {
    assert.equal(isAuthProxyPathAllowed("sign-up/email", "POST"), false);
    assert.equal(isAuthProxyPathAllowed("sign-in/social", "POST"), false);
    assert.equal(isAuthProxyPathAllowed("callback/google", "GET"), false);
    assert.equal(isAuthProxyPathAllowed("organization/list", "GET"), false);
  });
});