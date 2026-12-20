import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { serializeJsonLd } from "@/lib/seo/serialize-json-ld";

describe("serializeJsonLd", () => {
  it("escapes </script> so it cannot break out of the JSON-LD script tag", () => {
    const payload = { name: "</script><script>alert(1)</script>" };
    const serialized = serializeJsonLd(payload);
    assert.equal(serialized.includes("</script>"), false);
    assert.match(serialized, /\\u003c\/script>/);
  });
});