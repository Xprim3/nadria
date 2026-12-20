import assert from "node:assert/strict";
import test from "node:test";
import {
  startAdminReceiptPrintSession,
  type AdminReceiptPrintSessionHooks,
} from "@/lib/admin/admin-receipt-print-session";

function createMockHooks() {
  const rafCallbacks: FrameRequestCallback[] = [];
  const listeners = new Map<string, Set<() => void>>();
  let printCount = 0;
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

  return {
    hooks,
    flushRaf,
    fireAfterPrint,
    getPrintCount: () => printCount,
    getCallOrder: () => callOrder,
    hasAfterPrintListener: () => (listeners.get("afterprint")?.size ?? 0) > 0,
  };
}

test("startAdminReceiptPrintSession prints once after two animation frames", () => {
  const mock = createMockHooks();
  const cleanup = startAdminReceiptPrintSession(mock.hooks);

  assert.equal(mock.getPrintCount(), 0);
  mock.flushRaf();
  assert.equal(mock.getPrintCount(), 0);
  mock.flushRaf();
  assert.equal(mock.getPrintCount(), 1);
  assert.deepEqual(mock.getCallOrder(), ["print"]);
  cleanup();
});

test("startAdminReceiptPrintSession does not listen for afterprint", () => {
  const mock = createMockHooks();
  startAdminReceiptPrintSession(mock.hooks);
  mock.flushRaf();
  mock.flushRaf();
  assert.equal(mock.hasAfterPrintListener(), false);
});

test("immediate afterprint after print does not affect the print session", () => {
  const mock = createMockHooks();
  startAdminReceiptPrintSession(mock.hooks);
  mock.flushRaf();
  mock.flushRaf();
  assert.equal(mock.getPrintCount(), 1);
  mock.fireAfterPrint();
  assert.equal(mock.getPrintCount(), 1);
});

test("startAdminReceiptPrintSession cleanup cancels pending print before inner rAF runs", () => {
  const mock = createMockHooks();
  const cleanup = startAdminReceiptPrintSession(mock.hooks);
  mock.flushRaf();
  cleanup();
  mock.flushRaf();
  assert.equal(mock.getPrintCount(), 0);
});

test("startAdminReceiptPrintSession cleanup cancels pending print before outer rAF runs", () => {
  const mock = createMockHooks();
  const cleanup = startAdminReceiptPrintSession(mock.hooks);
  cleanup();
  mock.flushRaf();
  mock.flushRaf();
  assert.equal(mock.getPrintCount(), 0);
});