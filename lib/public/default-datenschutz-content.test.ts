import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import {
  DEFAULT_DATENSCHUTZ_CONTENT,
  defaultDatenschutzBodyForPage,
  privacyBodyFromStoredContent,
} from "./default-datenschutz-content";

const SOURCE_TEXT = readFileSync(
  new URL("./default-datenschutz-content.ts", import.meta.url),
  "utf8",
);

describe("defaultDatenschutzBodyForPage", () => {
  it("keeps Datenschutzerklärung, starts the remaining body with Stand, and includes all sections", () => {
    const body = defaultDatenschutzBodyForPage();
    assert.match(body, /^Datenschutzerklärung\nStand: 26\. Dezember 2026/);
    assert.match(body, /12\. Beschwerderecht/);
    assert.match(body, /https:\/\/www\.datenschutz\.rlp\.de/);
    assert.match(body, /8\. Google Maps/);
    assert.doesNotMatch(body, /^Datenschutz$/m);
  });

  it("preserves the full default document text", () => {
    const bodyLines = defaultDatenschutzBodyForPage().split("\n");
    assert.equal(bodyLines[0], "Datenschutzerklärung");
    assert.equal(
      ["Datenschutzerklärung", "Pizzeria Adria", ...bodyLines.slice(1)].join(
        "\n",
      ),
      DEFAULT_DATENSCHUTZ_CONTENT,
    );
  });

  it("keeps later Pizzeria Adria lines from the Verantwortlicher block", () => {
    const body = defaultDatenschutzBodyForPage();
    assert.match(body, /Pizzeria Adria\nInhaber Bashkim Aliu/);
  });
});

describe("privacyBodyFromStoredContent", () => {
  it("uses the default when stored content is empty", () => {
    assert.equal(privacyBodyFromStoredContent(null), defaultDatenschutzBodyForPage());
    assert.equal(privacyBodyFromStoredContent(""), defaultDatenschutzBodyForPage());
    assert.equal(privacyBodyFromStoredContent("   "), defaultDatenschutzBodyForPage());
  });

  it("lets admin-saved text override the default", () => {
    const saved = "Gespeicherter Datenschutztext aus dem Adminbereich.";
    assert.equal(privacyBodyFromStoredContent(saved), saved);
    assert.equal(privacyBodyFromStoredContent(`  ${saved}  `), saved);
  });
});

describe("DEFAULT_DATENSCHUTZ_CONTENT", () => {
  it("is embedded as a template literal in the default module", () => {
    assert.match(SOURCE_TEXT, /export const DEFAULT_DATENSCHUTZ_CONTENT = `/);
    assert.equal(DEFAULT_DATENSCHUTZ_CONTENT.split("\n")[0], "Datenschutzerklärung");
    assert.equal(
      DEFAULT_DATENSCHUTZ_CONTENT.split("\n").at(-1),
      "https://www.datenschutz.rlp.de",
    );
  });
});
