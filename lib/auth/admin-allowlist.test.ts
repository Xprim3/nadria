import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import {
  isAdminUserAllowed,
  isAllowlistedAdminEmail,
  parseAdminAllowlistEmails,
} from "@/lib/auth/admin-allowlist";

const original = process.env.ADMIN_EMAILS;

afterEach(() => {
  if (original === undefined) delete process.env.ADMIN_EMAILS;
  else process.env.ADMIN_EMAILS = original;
});

describe("parseAdminAllowlistEmails", () => {
  it("fail-closes when unset", () => {
    delete process.env.ADMIN_EMAILS;
    assert.equal(parseAdminAllowlistEmails().size, 0);
    assert.equal(isAllowlistedAdminEmail("admin@example.com"), false);
  });

  it("parses comma-separated emails case-insensitively", () => {
    process.env.ADMIN_EMAILS = " Admin@Example.com , ops@example.com ";
    const set = parseAdminAllowlistEmails();
    assert.equal(set.size, 2);
    assert.equal(isAllowlistedAdminEmail("admin@example.com"), true);
    assert.equal(isAllowlistedAdminEmail("OPS@example.com"), true);
  });
});

describe("isAdminUserAllowed", () => {
  it("rejects banned users even when allowlisted", () => {
    process.env.ADMIN_EMAILS = "admin@example.com";
    assert.equal(
      isAdminUserAllowed({ email: "admin@example.com", banned: true }),
      false,
    );
  });

  it("allows allowlisted non-banned users", () => {
    process.env.ADMIN_EMAILS = "admin@example.com";
    assert.equal(
      isAdminUserAllowed({ email: "admin@example.com", banned: false }),
      true,
    );
  });
});