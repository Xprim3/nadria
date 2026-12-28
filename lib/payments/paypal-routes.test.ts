import { it } from "node:test";
import assert from "node:assert/strict";
import { POST as capture } from "@/app/api/payments/paypal/capture-order/route";
import { POST as create } from "@/app/api/payments/paypal/create-order/route";

function request(body: unknown) {
  return new Request("https://example.org/api/payments/paypal/capture-order", {
    method: "POST",
    headers: { origin: "https://example.org", host: "example.org" },
    body: JSON.stringify(body),
  });
}

it("keeps PayPal off by default even if a public client ID exists", async () => {
  delete process.env.DATABASE_URL;
  delete process.env.NEXT_PUBLIC_PAYPAL_ENABLED;
  process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID = "test";
  for (const post of [create, capture]) {
    assert.equal((await post(request({}))).status, 503);
  }
  process.env.NEXT_PUBLIC_PAYPAL_ENABLED = "true";
  for (const body of [null, {}, { paypalOrderId: 1, publicToken: [] }]) {
    assert.equal((await capture(request(body))).status, 400);
  }
});
