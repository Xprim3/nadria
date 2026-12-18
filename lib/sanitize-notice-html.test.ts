import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { sanitizeNoticeHtml } from "@/lib/sanitize-notice-html";

describe("sanitizeNoticeHtml", () => {
  it("strips scripts and event handlers", () => {
    const dirty =
      '<p onclick="alert(1)">Hi</p><script>alert(1)</script><strong>ok</strong>';
    const clean = sanitizeNoticeHtml(dirty);
    assert.match(clean, /<strong>ok<\/strong>/);
    assert.doesNotMatch(clean, /script/i);
    assert.doesNotMatch(clean, /onclick/i);
  });

  it("removes javascript: links", () => {
    const clean = sanitizeNoticeHtml('<a href="javascript:alert(1)">x</a>');
    assert.doesNotMatch(clean, /javascript:/i);
  });

  it("keeps safe formatting tags", () => {
    const clean = sanitizeNoticeHtml(
      '<p>Text <em>emphasis</em> and <a href="https://example.com">link</a></p>',
    );
    assert.match(clean, /<p>/);
    assert.match(clean, /href="https:\/\/example.com"/);
    assert.match(clean, /rel="noopener noreferrer"/);
  });
});