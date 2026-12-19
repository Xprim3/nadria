import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import type { SessionData } from "@neon/auth/server";
import { isAdminUserAllowed } from "@/lib/auth/admin-allowlist";
import { resolveAdminSessionUserFromAuthCalls } from "@/lib/auth/resolve-admin-user";

const adminSessionData = {
  user: { email: "admin@example.com", banned: false },
  session: { id: "s1", expiresAt: new Date(), token: "t", userId: "u1" },
} as unknown as SessionData;

const COOKIE_WRITE_ERROR = new Error(
  "Cookies can only be modified in a Server Action or Route Handler",
);

const originalAdminEmails = process.env.ADMIN_EMAILS;

afterEach(() => {
  if (originalAdminEmails === undefined) delete process.env.ADMIN_EMAILS;
  else process.env.ADMIN_EMAILS = originalAdminEmails;
});

describe("resolveAdminSessionUserFromAuthCalls", () => {
  it("returns false for hasAdminSession flow when getSession hits cookie write restriction", async () => {
    const user = await resolveAdminSessionUserFromAuthCalls(
      {
        getSession: async () => {
          throw COOKIE_WRITE_ERROR;
        },
      },
      async () => null,
    );
    assert.equal(user, null);
    assert.equal(isAdminUserAllowed(user), false);
  });

  it("returns allowlisted admin user when getSession succeeds", async () => {
    const user = await resolveAdminSessionUserFromAuthCalls(
      {
        getSession: async () => ({
          data: adminSessionData,
        }),
      },
      async () => null,
    );
    process.env.ADMIN_EMAILS = "admin@example.com";
    assert.equal(isAdminUserAllowed(user), true);
  });

  it("uses read-only session fallback when getSession cannot write cookies", async () => {
    const user = await resolveAdminSessionUserFromAuthCalls(
      {
        getSession: async () => {
          throw COOKIE_WRITE_ERROR;
        },
      },
      async () => adminSessionData,
    );
    process.env.ADMIN_EMAILS = "admin@example.com";
    assert.equal(isAdminUserAllowed(user), true);
  });

  it("returns null when auth is not configured", async () => {
    assert.equal(
      await resolveAdminSessionUserFromAuthCalls(null, async () => null),
      null,
    );
  });

  it("rethrows unexpected errors from getSession", async () => {
    await assert.rejects(
      () =>
        resolveAdminSessionUserFromAuthCalls(
          {
            getSession: async () => {
              throw new Error("upstream down");
            },
          },
          async () => null,
        ),
      /upstream down/,
    );
  });
});