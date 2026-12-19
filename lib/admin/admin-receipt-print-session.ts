export const ADMIN_RECEIPT_PRINT_DISMISS_FALLBACK_MS = 60_000;

export type AdminReceiptPrintSessionHooks = {
  requestAnimationFrame: (callback: FrameRequestCallback) => number;
  cancelAnimationFrame: (handle: number) => void;
  addEventListener: (
    type: string,
    listener: () => void,
    options?: boolean | AddEventListenerOptions,
  ) => void;
  removeEventListener: (type: string, listener: () => void) => void;
  setTimeout: (callback: () => void, delay: number) => ReturnType<typeof setTimeout>;
  clearTimeout: (handle: ReturnType<typeof setTimeout>) => void;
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
  setTimeout: (cb, delay) => setTimeout(cb, delay),
  clearTimeout: (id) => clearTimeout(id),
  print: () => window.print(),
};

/** Schedules one print + dismiss via afterprint (with timeout fallback). Returns cleanup. */
export function startAdminReceiptPrintSession(
  onDismiss: () => void,
  hooks: AdminReceiptPrintSessionHooks = defaultHooks,
): () => void {
  let cancelled = false;
  let dismissed = false;
  let fallbackId: ReturnType<typeof setTimeout> | undefined;

  const dismiss = () => {
    if (cancelled || dismissed) return;
    dismissed = true;
    if (fallbackId !== undefined) {
      hooks.clearTimeout(fallbackId);
      fallbackId = undefined;
    }
    hooks.removeEventListener("afterprint", onAfterPrint);
    onDismiss();
  };

  function onAfterPrint() {
    dismiss();
  }

  const frame = hooks.requestAnimationFrame(() => {
    if (cancelled || dismissed) return;
    hooks.addEventListener("afterprint", onAfterPrint, { once: true });
    hooks.print();
    fallbackId = hooks.setTimeout(dismiss, ADMIN_RECEIPT_PRINT_DISMISS_FALLBACK_MS);
  });

  return () => {
    cancelled = true;
    hooks.cancelAnimationFrame(frame);
    hooks.removeEventListener("afterprint", onAfterPrint);
    if (fallbackId !== undefined) {
      hooks.clearTimeout(fallbackId);
    }
  };
}