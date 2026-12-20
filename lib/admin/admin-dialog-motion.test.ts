import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  adminDialogUnmountDelayMs,
  adminModalBodyScrollClass,
  adminModalPanelMotionClass,
  adminModalPanelSurfaceClass,
  adminModalShellLayoutClass,
} from "@/lib/admin/admin-dialog-motion";

describe("adminDialogUnmountDelayMs", () => {
  it("returns zero when reduced motion is preferred", () => {
    assert.equal(adminDialogUnmountDelayMs(true), 0);
  });

  it("waits through the transition when motion is allowed", () => {
    assert.equal(adminDialogUnmountDelayMs(false), 240);
  });
});

describe("adminModalShellLayoutClass", () => {
  it("centers dialog modals on sm+", () => {
    assert.match(adminModalShellLayoutClass("dialog"), /sm:items-center/);
  });

  it("docks drawer modals to the right on md+", () => {
    assert.match(adminModalShellLayoutClass("drawer"), /md:justify-end/);
  });

  it("stretches drawer modals to full viewport height on mobile", () => {
    assert.match(adminModalShellLayoutClass("drawer"), /items-stretch/);
  });
});

describe("adminModalPanelMotionClass", () => {
  it("slides drawer panels in from the right on desktop", () => {
    assert.match(adminModalPanelMotionClass("drawer", true), /md:translate-x-0/);
    assert.match(adminModalPanelMotionClass("drawer", false), /md:translate-x-full/);
  });

  it("slides drawer panels up from the bottom on mobile", () => {
    assert.match(adminModalPanelMotionClass("drawer", true), /translate-y-0/);
    assert.match(adminModalPanelMotionClass("drawer", false), /translate-y-full/);
  });

  it("scales dialog panels on sm+ when closing", () => {
    assert.match(adminModalPanelMotionClass("dialog", false), /sm:scale-\[0\.98\]/);
  });
});

describe("adminModalPanelSurfaceClass", () => {
  it("fills the viewport on mobile drawer", () => {
    const drawer = adminModalPanelSurfaceClass("drawer", "sm:max-w-lg");
    assert.match(drawer, /h-\[100dvh\]/);
    assert.match(drawer, /max-h-\[100dvh\]/);
    assert.match(drawer, /rounded-none/);
    assert.doesNotMatch(drawer, /90dvh/);
  });

  it("limits drawer width on desktop", () => {
    assert.match(
      adminModalPanelSurfaceClass("drawer", "sm:max-w-lg"),
      /md:max-w-\[440px\]/,
    );
  });

  it("exposes a single touch-friendly scroll region class", () => {
    const scrollClass = adminModalBodyScrollClass();
    assert.match(scrollClass, /admin-modal-scroll/);
    assert.match(scrollClass, /touch-pan-y/);
    assert.match(scrollClass, /min-h-0/);
    assert.match(scrollClass, /overflow-y-auto/);
    assert.match(scrollClass, /overscroll-contain/);
  });

  it("applies dialog max width only for dialog variant", () => {
    const dialog = adminModalPanelSurfaceClass("dialog", "sm:max-w-2xl");
    const drawer = adminModalPanelSurfaceClass("drawer", "sm:max-w-2xl");
    assert.match(dialog, /sm:max-w-2xl/);
    assert.doesNotMatch(drawer, /sm:max-w-2xl/);
  });
});