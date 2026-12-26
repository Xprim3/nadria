import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { verifySameOriginRequest } from "@/lib/security/same-origin";

const envSiteUrlKey = "NEXT_PUBLIC_SITE_URL";
let savedSiteUrl: string | undefined;

afterEach(() => {
  if (savedSiteUrl === undefined) {
    delete process.env[envSiteUrlKey];
  } else {
    process.env[envSiteUrlKey] = savedSiteUrl;
  }
  savedSiteUrl = undefined;
});

function withSiteUrl(siteUrl: string | undefined, fn: () => void): void {
  savedSiteUrl = process.env[envSiteUrlKey];
  if (siteUrl === undefined) {
    delete process.env[envSiteUrlKey];
  } else {
    process.env[envSiteUrlKey] = siteUrl;
  }
  fn();
}

function postRequest(
  url: string,
  headers: Record<string, string>,
): Request {
  return new Request(url, { method: "POST", headers });
}

describe("verifySameOriginRequest", () => {
  it("allows Origin matching the request URL when site URL differs", () => {
    withSiteUrl("https://nadria.vercel.app", () => {
      const request = postRequest("https://www.adriatrier.de/api/reservations", {
        origin: "https://www.adriatrier.de",
      });
      assert.equal(verifySameOriginRequest(request), true);
    });
  });

  it("allows apex and www origins when site URL is configured to www", () => {
    withSiteUrl("https://www.adriatrier.de", () => {
      const www = postRequest("https://www.adriatrier.de/api/orders", {
        origin: "https://www.adriatrier.de",
      });
      const apex = postRequest("https://adriatrier.de/api/orders", {
        origin: "https://adriatrier.de",
      });
      assert.equal(verifySameOriginRequest(www), true);
      assert.equal(verifySameOriginRequest(apex), true);
    });
  });

  it("allows apex and www origins when site URL is configured to apex", () => {
    withSiteUrl("https://adriatrier.de", () => {
      const www = postRequest("https://www.adriatrier.de/api/orders", {
        origin: "https://www.adriatrier.de",
      });
      const apex = postRequest("https://adriatrier.de/api/orders", {
        origin: "https://adriatrier.de",
      });
      assert.equal(verifySameOriginRequest(www), true);
      assert.equal(verifySameOriginRequest(apex), true);
    });
  });

  it("rejects cross-origin and prefix-spoofed Origin values", () => {
    withSiteUrl("https://www.adriatrier.de", () => {
      const evil = postRequest("https://www.adriatrier.de/api/orders", {
        origin: "https://evil.example",
      });
      const spoof = postRequest("https://www.adriatrier.de/api/orders", {
        origin: "https://www.adriatrier.de.evil.com",
      });
      assert.equal(verifySameOriginRequest(evil), false);
      assert.equal(verifySameOriginRequest(spoof), false);
    });
  });

  it("rejects missing Origin header", () => {
    withSiteUrl("https://www.adriatrier.de", () => {
      const request = postRequest("https://www.adriatrier.de/api/orders", {});
      assert.equal(verifySameOriginRequest(request), false);
    });
  });

  it("allows Origin derived from forwarded host when request URL host differs", () => {
    withSiteUrl("https://nadria.vercel.app", () => {
      const request = postRequest("http://127.0.0.1:3000/api/reservations", {
        origin: "https://www.adriatrier.de",
        host: "www.adriatrier.de",
        "x-forwarded-proto": "https",
      });
      assert.equal(verifySameOriginRequest(request), true);
    });
  });

  it("does not treat forged host values as allowed origins", () => {
    withSiteUrl("https://www.adriatrier.de", () => {
      const injected = postRequest("https://www.adriatrier.de/api/orders", {
        origin: "https://evil.example",
        host: "evil.example",
        "x-forwarded-proto": "https",
      });
      assert.equal(verifySameOriginRequest(injected), false);
    });
  });
});