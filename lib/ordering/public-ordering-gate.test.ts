import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  PUBLIC_RESERVATION_DISABLED_MESSAGE,
  isPublicOrderingGateOpen,
} from "@/lib/ordering/public-ordering-gate";

describe("isPublicOrderingGateOpen", () => {
  it("blocks public visitors when ordering is disabled", () => {
    assert.equal(isPublicOrderingGateOpen(false, false), false);
  });

  it("allows public visitors when ordering is enabled", () => {
    assert.equal(isPublicOrderingGateOpen(true, false), true);
  });

  it("allows admin preview when ordering is disabled", () => {
    assert.equal(isPublicOrderingGateOpen(false, true), true);
  });

  it("allows admins when ordering is enabled", () => {
    assert.equal(isPublicOrderingGateOpen(true, true), true);
  });
});

describe("PUBLIC_RESERVATION_DISABLED_MESSAGE", () => {
  it("matches the guest-facing copy", () => {
    assert.equal(
      PUBLIC_RESERVATION_DISABLED_MESSAGE,
      "Tischreservierungen sind derzeit nicht verfügbar.",
    );
  });
});