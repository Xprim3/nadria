export type AdminReceiptPrintSessionHooks = {
  requestAnimationFrame: (callback: FrameRequestCallback) => number;
  cancelAnimationFrame: (handle: number) => void;
  addEventListener: (
    type: string,
    listener: () => void,
    options?: boolean | AddEventListenerOptions,
  ) => void;
  removeEventListener: (type: string, listener: () => void) => void;
  print: () => void;
};

const defaultHooks: AdminReceiptPrintSessionHooks = {
  requestAnimationFrame: (cb) => requestAnimationFrame(cb),
  cancelAnimationFrame: (id) => cancelAnimationFrame(id),
  addEventListener: (type, listener, options) => {
    window.addEventListener(type, listener, options);
  },
  removeEventListener: (type, listener) => {
    window.removeEventListener(type, listener);
  },
  print: () => window.print(),
};

/** Schedules one `print()` after two animation frames. Returns cleanup (StrictMode-safe). */
export function startAdminReceiptPrintSession(
  hooks: AdminReceiptPrintSessionHooks = defaultHooks,
): () => void {
  let cancelled = false;
  let innerFrame: number | undefined;

  const outerFrame = hooks.requestAnimationFrame(() => {
    if (cancelled) return;
    innerFrame = hooks.requestAnimationFrame(() => {
      if (cancelled) return;
      hooks.print();
    });
  });

  return () => {
    cancelled = true;
    if (outerFrame !== undefined) {
      hooks.cancelAnimationFrame(outerFrame);
    }
    if (innerFrame !== undefined) {
      hooks.cancelAnimationFrame(innerFrame);
    }
  };
}