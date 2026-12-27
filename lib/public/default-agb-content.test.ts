import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  DEFAULT_AGB_CONTENT,
  defaultAgbBodyForPage,
} from "./default-agb-content";

describe("defaultAgbBodyForPage", () => {
  it("starts with Stand date and includes all section headings", () => {
    const body = defaultAgbBodyForPage();
    assert.match(body, /^Stand: 26\. Dezember 2026/);
    assert.match(body, /15\. Schlussbestimmungen/);
    assert.match(
      body,
      /Sollten einzelne Bestimmungen unwirksam sein, bleibt der Vertrag im Übrigen wirksam\./,
    );
    assert.doesNotMatch(body, /^Allgemeine Geschäftsbedingungen/m);
  });

  it("preserves full default document text", () => {
    const body = defaultAgbBodyForPage();
    assert.equal(
      `Allgemeine Geschäftsbedingungen\nPizzeria Adria\n${body}`,
      DEFAULT_AGB_CONTENT,
    );
  });
});