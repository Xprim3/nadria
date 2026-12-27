import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getResendMailConfig } from "@/lib/email/config";

describe("getResendMailConfig", () => {
  it("returns null when api key or from email is missing", () => {
    assert.equal(getResendMailConfig({}), null);
    assert.equal(
      getResendMailConfig({ RESEND_API_KEY: "re_test" }),
      null,
    );
    assert.equal(
      getResendMailConfig({ RESEND_FROM_EMAIL: "Adria <noreply@example.com>" }),
      null,
    );
  });

  it("returns trimmed config when both are set", () => {
    assert.deepEqual(
      getResendMailConfig({
        RESEND_API_KEY: " re_test ",
        RESEND_FROM_EMAIL: " Pizzeria Adria <noreply@example.com> ",
      }),
      {
        apiKey: "re_test",
        fromEmail: "Pizzeria Adria <noreply@example.com>",
      },
    );
  });
});
