import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  ADMIN_DIALOG_TRANSITION_MS,
  adminDialogUnmountDelayMs,
} from "@/lib/admin/admin-dialog-motion";

describe("adminDialogUnmountDelayMs", () => {
  it("returns zero when reduced motion is preferred", () => {
    assert.equal(adminDialogUnmountDelayMs(true), 0);
  });

  it("includes transition duration and buffer when motion is allowed", () => {
    assert.equal(
      adminDialogUnmountDelayMs(false),
      ADMIN_DIALOG_TRANSITION_MS + 40,
    );
  });
});