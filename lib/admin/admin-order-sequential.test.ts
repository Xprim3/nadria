import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  formatAdminOrderSequentialLabel,
  parseAdminOrderSequentialNumber,
} from "@/lib/admin/admin-order-sequential";

describe("parseAdminOrderSequentialNumber", () => {
  it("reads trailing sequence from ADR daily numbers", () => {
    assert.equal(parseAdminOrderSequentialNumber("ADR-20261220-001"), 1);
    assert.equal(parseAdminOrderSequentialNumber("ADR-20261220-005"), 5);
    assert.equal(parseAdminOrderSequentialNumber("ADR-20261220-120"), 120);
  });

  it("returns null when no trailing sequence exists", () => {
    assert.equal(parseAdminOrderSequentialNumber("ADR-CUSTOM"), null);
    assert.equal(parseAdminOrderSequentialNumber(""), null);
  });
});

describe("formatAdminOrderSequentialLabel", () => {
  it("formats parsed sequence as #N", () => {
    assert.equal(formatAdminOrderSequentialLabel("ADR-20261220-003"), "#3");
  });

  it("uses chronological fallback when sequence is missing", () => {
    assert.equal(formatAdminOrderSequentialLabel("ADR-X", 7), "#7");
  });

  it("returns #? when neither parse nor fallback is available", () => {
    assert.equal(formatAdminOrderSequentialLabel("ADR-X"), "#?");
  });
});