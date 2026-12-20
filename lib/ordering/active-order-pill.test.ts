import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  activeOrderPillBottomClass,
  activeOrderTrackingHref,
  evaluateActiveOrderStatusResponse,
  isActiveOrderDismissed,
  isActiveOrderTrackingPath,
  shouldHideActiveOrderPill,
  shouldShowActiveOrderPill,
} from "@/lib/ordering/active-order-pill";
import type { StoredActiveOrder } from "@/lib/ordering/active-order-storage";

const SAMPLE_ORDER: StoredActiveOrder = {
  token: "c".repeat(32),
  orderNumber: "A-101",
  savedAt: Date.now(),
};

describe("active order pill helpers", () => {
  it("builds tracking href with encoded token", () => {
    const token = "abcd+slash/test";
    assert.equal(activeOrderTrackingHref(token), `/bestellung/${encodeURIComponent(token)}`);
  });

  it("detects tracking and admin paths to hide the pill", () => {
    assert.equal(isActiveOrderTrackingPath("/bestellung/abc123"), true);
    assert.equal(isActiveOrderTrackingPath("/bestellung/abc/extra"), false);
    assert.equal(shouldHideActiveOrderPill("/admin/dashboard"), true);
    assert.equal(shouldHideActiveOrderPill("/bestellung/" + "t".repeat(32)), true);
    assert.equal(shouldHideActiveOrderPill("/"), false);
    assert.equal(shouldHideActiveOrderPill("/bestellen"), false);
  });

  it("shows pill only when order exists and is not dismissed", () => {
    assert.equal(
      shouldShowActiveOrderPill({
        pathname: "/",
        order: SAMPLE_ORDER,
        sessionDismissed: false,
        reactDismissedToken: null,
      }),
      true,
    );
    assert.equal(
      shouldShowActiveOrderPill({
        pathname: `/bestellung/${SAMPLE_ORDER.token}`,
        order: SAMPLE_ORDER,
        sessionDismissed: false,
        reactDismissedToken: null,
      }),
      false,
    );
    assert.equal(
      shouldShowActiveOrderPill({
        pathname: "/",
        order: null,
        sessionDismissed: false,
        reactDismissedToken: null,
      }),
      false,
    );
    assert.equal(
      isActiveOrderDismissed(SAMPLE_ORDER.token, true, null),
      true,
    );
    assert.equal(
      isActiveOrderDismissed(SAMPLE_ORDER.token, false, SAMPLE_ORDER.token),
      true,
    );
  });

  it("lifts pill above homepage scroll-to-top and mobile CTA, and ordering cart", () => {
    const home = activeOrderPillBottomClass("/");
    assert.match(home, /max-sm:bottom-\[calc\(env\(safe-area-inset-bottom,0px\)\+9\.5rem\)\]/);
    assert.match(home, /sm:bottom-\[calc\(env\(safe-area-inset-bottom,0px\)\+5rem\)\]/);

    const bestellen = activeOrderPillBottomClass("/bestellen");
    assert.match(bestellen, /max-lg:bottom-\[calc\(env\(safe-area-inset-bottom,0px\)\+6\.5rem\)\]/);
    assert.match(bestellen, /lg:bottom-6/);

    assert.match(activeOrderPillBottomClass("/kontakt"), /bottom-\[max/);
  });

  it("clears storage on terminal, missing, or expired API responses", () => {
    assert.deepEqual(
      evaluateActiveOrderStatusResponse(404, null),
      { action: "clear" },
    );
    assert.deepEqual(
      evaluateActiveOrderStatusResponse(410, { expired: true }),
      { action: "clear" },
    );
    assert.deepEqual(
      evaluateActiveOrderStatusResponse(200, { status: "completed" }),
      { action: "clear" },
    );
    assert.deepEqual(
      evaluateActiveOrderStatusResponse(200, { status: "cancelled" }),
      { action: "clear" },
    );
    assert.deepEqual(
      evaluateActiveOrderStatusResponse(200, { status: "preparing" }),
      { action: "keep", status: "preparing" },
    );
    assert.deepEqual(
      evaluateActiveOrderStatusResponse(503, null),
      { action: "ignore" },
    );
  });
});