import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  formatPosDocumentTitle,
  POS_BASE_DOCUMENT_TITLE,
} from "@/lib/admin/pos-tab-title";

describe("formatPosDocumentTitle", () => {
  it("restores the base title when nothing is pending", () => {
    assert.equal(formatPosDocumentTitle(0), POS_BASE_DOCUMENT_TITLE);
  });

  it("uses singular copy for one pending order", () => {
    assert.equal(
      formatPosDocumentTitle(1),
      "(1) New Order! | Live Order POS",
    );
  });

  it("uses plural copy for multiple pending orders", () => {
    assert.equal(
      formatPosDocumentTitle(3),
      "(3) New Orders! | Live Order POS",
    );
  });
});