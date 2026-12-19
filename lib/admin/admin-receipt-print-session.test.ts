import assert from "node:assert/strict";
import test from "node:test";
import {
  ADMIN_RECEIPT_PRINT_DISMISS_FALLBACK_MS,
  startAdminReceiptPrintSession,
  type AdminReceiptPrintSessionHooks,
} from "@/lib/admin/admin-receipt-print-session";

function createMockHooks() {
  const rafCallbacks: FrameRequestCallback[] = [];
  const listeners = new Map<string, Set<() => void>>();
  let printCount = 0;
  let timeoutId = 0;
  const timeouts = new Map<ReturnType<typeof setTimeout>, () => void>();
  const callOrder: string[] = [];

  const hooks: AdminReceiptPrintSessionHooks = {
    requestAnimationFrame: (cb) => {
      rafCallbacks.push(cb);
      return rafCallbacks.length;
    },
    cancelAnimationFrame: () => {},
    addEventListener: (type, listener, options) => {
      if (options && typeof options === "object" && options.once) {
        const wrapper = () => {
          listener();
          hooks.removeEventListener(type, wrapper);
        };
        const set = listeners.get(type) ?? new Set();
        set.add(wrapper);
        listeners.set(type, set);
        return;
      }
      const set = listeners.get(type) ?? new Set();
      set.add(listener);
      listeners.set(type, set);
    },
    removeEventListener: (type, listener) => {
      listeners.get(type)?.delete(listener);
    },
    setTimeout: (cb, delay) => {
      callOrder.push("setTimeout");
      assert.equal(delay, ADMIN_RECEIPT_PRINT_DISMISS_FALLBACK_MS);
      timeoutId += 1;
      const handle = timeoutId as unknown as ReturnType<typeof setTimeout>;
      timeouts.set(handle, cb);
      return handle;
    },
    clearTimeout: (id) => {
      timeouts.delete(id);
    },
    print: () => {
      callOrder.push("print");
      printCount += 1;
    },
  };

  const flushRaf = () => {
    const pending = [...rafCallbacks];
    rafCallbacks.length = 0;
    for (const cb of pending) {
      cb(0);
    }
  };

  const fireAfterPrint = () => {
    for (const listener of listeners.get("afterprint") ?? []) {
      listener();
    }
  };

  const fireFallback = () => {
    for (const cb of timeouts.values()) {
      cb();
    }
    timeouts.clear();
  };

  return {
    hooks,
    flushRaf,
    fireAfterPrint,
    fireFallback,
    getPrintCount: () => printCount,
    getCallOrder: () => callOrder,
  };
}

test("startAdminReceiptPrintSession prints once after rAF and dismisses on afterprint", () => {
  let dismissCount = 0;
  const mock = createMockHooks();
  const cleanup = startAdminReceiptPrintSession(() => {
    dismissCount += 1;
  }, mock.hooks);

  assert.equal(mock.getPrintCount(), 0);
  mock.flushRaf();
  assert.equal(mock.getPrintCount(), 1);
  assert.equal(dismissCount, 0);

  mock.fireAfterPrint();
  assert.equal(dismissCount, 1);
  cleanup();
});

test("startAdminReceiptPrintSession schedules fallback only after print returns", () => {
  const mock = createMockHooks();
  startAdminReceiptPrintSession(() => {}, mock.hooks);

  mock.flushRaf();
  assert.deepEqual(mock.getCallOrder(), ["print", "setTimeout"]);
});

test("startAdminReceiptPrintSession dismisses via timeout fallback when afterprint never fires", () => {
  let dismissCount = 0;
  const mock = createMockHooks();
  startAdminReceiptPrintSession(() => {
    dismissCount += 1;
  }, mock.hooks);

  mock.flushRaf();
  mock.fireFallback();
  assert.equal(dismissCount, 1);
});

test("startAdminReceiptPrintSession cleanup cancels pending print before rAF runs", () => {
  const mock = createMockHooks();
  const cleanup = startAdminReceiptPrintSession(() => {}, mock.hooks);
  cleanup();
  mock.flushRaf();
  assert.equal(mock.getPrintCount(), 0);
});