import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  adminModalOrderSnapshotAfterExitComplete,
  mergeAdminModalOrderSnapshot,
  shouldMountAdminModalWithOrderSnapshot,
} from "@/lib/admin/admin-modal-order-snapshot";

const row = { id: "a" };

describe("mergeAdminModalOrderSnapshot", () => {
  it("prefers live incoming order when present", () => {
    const next = { id: "b" };
    assert.deepEqual(mergeAdminModalOrderSnapshot(row, next), next);
  });

  it("falls back to snapshot when incoming is null during close", () => {
    assert.deepEqual(mergeAdminModalOrderSnapshot(row, null), row);
  });

  it("returns null when both are null", () => {
    assert.equal(mergeAdminModalOrderSnapshot(null, null), null);
  });
});

describe("shouldMountAdminModalWithOrderSnapshot", () => {
  it("mounts while open even without snapshot", () => {
    assert.equal(shouldMountAdminModalWithOrderSnapshot(true, null, row), true);
  });

  it("stays mounted after open becomes false until snapshot is cleared", () => {
    assert.equal(shouldMountAdminModalWithOrderSnapshot(false, row, null), true);
  });

  it("unmounts when closed and snapshot is cleared", () => {
    assert.equal(shouldMountAdminModalWithOrderSnapshot(false, null, null), false);
  });
});

describe("adminModalOrderSnapshotAfterExitComplete", () => {
  it("returns null to clear retained snapshot", () => {
    assert.equal(adminModalOrderSnapshotAfterExitComplete(false), null);
  });

  it("throws if exit completes while still open", () => {
    assert.throws(() => adminModalOrderSnapshotAfterExitComplete(true));
  });
});