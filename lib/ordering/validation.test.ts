import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  parseNonNegativeCents,
  parsePositiveMinutes,
  parsePriceToCents,
  parseVatRate,
  validateModifierBounds,
} from "./validation";

describe("parseVatRate", () => {
  it("accepts 7 and 19", () => {
    assert.equal(parseVatRate(7), 7);
    assert.equal(parseVatRate(19), 19);
  });

  it("rejects other values", () => {
    assert.throws(() => parseVatRate(8));
  });
});

describe("parsePriceToCents", () => {
  it("parses EUR with comma", () => {
    assert.equal(parsePriceToCents("1,90"), 190);
  });

  it("rejects negative prices", () => {
    assert.throws(() => parsePriceToCents("-1"));
  });
});

describe("validateModifierBounds", () => {
  it("requires min 1 when required", () => {
    assert.throws(() =>
      validateModifierBounds({
        isRequired: true,
        minSelect: 0,
        maxSelect: 1,
      }),
    );
  });

  it("rejects max below min", () => {
    assert.throws(() =>
      validateModifierBounds({
        isRequired: false,
        minSelect: 2,
        maxSelect: 1,
      }),
    );
  });
});

describe("parseNonNegativeCents", () => {
  it("rejects negative amounts", () => {
    assert.throws(() => parseNonNegativeCents(-1, "Test"));
  });
});

describe("parsePositiveMinutes", () => {
  it("rejects zero", () => {
    assert.throws(() => parsePositiveMinutes(0, "Time"));
  });
});