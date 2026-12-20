"use client";

import { useEffect, useRef, useState } from "react";
import type { PlaceOrderInput } from "@/lib/ordering/types";

type PayPalButtonsInstance = {
  render: (container: HTMLElement) => Promise<void>;
  close: () => void;
};

type PayPalSdk = {
  Buttons: (config: {
    style?: { layout?: string; color?: string; shape?: string; label?: string };
    createOrder: () => Promise<string>;
    onApprove: (data: { orderID: string }) => Promise<void>;
    onCancel?: () => void;
    onError?: (err: unknown) => void;
  }) => PayPalButtonsInstance;
};

declare global {
  interface Window {
    paypal?: PayPalSdk;
  }
}

const SDK_ID = "paypal-js-sdk";

function loadPayPalSdk(clientId: string, cspNonce?: string): Promise<PayPalSdk> {
  if (window.paypal) return Promise.resolve(window.paypal);

  return new Promise((resolve, reject) => {
    const existing = document.getElementById(SDK_ID) as HTMLScriptElement | null;
    if (existing) {
      const onLoad = () => {
        existing.removeEventListener("load", onLoad);
        if (window.paypal) resolve(window.paypal);
        else reject(new Error("PayPal SDK missing."));
      };
      existing.addEventListener("load", onLoad);
      return;
    }

    const script = document.createElement("script");
    script.id = SDK_ID;
    script.src = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(clientId)}&currency=EUR&intent=capture&locale=de_DE&enable-funding=card`;
    script.async = true;
    if (cspNonce) {
      script.nonce = cspNonce;
      script.setAttribute("data-csp-nonce", cspNonce);
    }
    script.onload = () => {
      if (window.paypal) resolve(window.paypal);
      else reject(new Error("PayPal SDK missing."));
    };
    script.onerror = () => reject(new Error("PayPal SDK failed to load."));
    document.body.appendChild(script);
  });
}

export type PayPalCheckoutButtonsProps = {
  paypalClientId: string;
  cspNonce?: string;
  disabled: boolean;
  buildPlaceOrderBody: () => PlaceOrderInput;
  validateBeforeCreate?: () => string | null;
  onPaid: (input: { publicToken: string; orderNumber: string }) => void;
  onInlineError: (message: string) => void;
};

export function PayPalCheckoutButtons({
  paypalClientId,
  cspNonce,
  disabled,
  buildPlaceOrderBody,
  validateBeforeCreate,
  onPaid,
  onInlineError,
}: PayPalCheckoutButtonsProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonsRef = useRef<PayPalButtonsInstance | null>(null);
  const sessionRef = useRef<{ publicToken: string; orderNumber: string } | null>(
    null,
  );
  const buildBodyRef = useRef(buildPlaceOrderBody);
  const validateRef = useRef(validateBeforeCreate);

  const [sdkReady, setSdkReady] = useState(false);

  useEffect(() => {
    buildBodyRef.current = buildPlaceOrderBody;
  }, [buildPlaceOrderBody]);

  useEffect(() => {
    validateRef.current = validateBeforeCreate;
  }, [validateBeforeCreate]);

  useEffect(() => {
    let cancelled = false;
    void loadPayPalSdk(paypalClientId, cspNonce)
      .then(() => {
        if (!cancelled) setSdkReady(true);
      })
      .catch(() => {
        if (!cancelled) {
          onInlineError(
            "PayPal konnte nicht geladen werden. Bitte versuche es später oder wähle Barzahlung.",
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [cspNonce, paypalClientId, onInlineError]);

  useEffect(() => {
    if (!sdkReady || !window.paypal || !containerRef.current) return;

    buttonsRef.current?.close();
    containerRef.current.innerHTML = "";

    const buttons = window.paypal.Buttons({
      style: { layout: "vertical", shape: "rect", color: "gold", label: "paypal" },
      createOrder: async () => {
        onInlineError("");
        const validationMessage = validateRef.current?.() ?? null;
        if (validationMessage) {
          onInlineError(validationMessage);
          throw new Error(validationMessage);
        }
        const res = await fetch("/api/payments/paypal/create-order", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(buildBodyRef.current()),
        });
        const json = (await res.json()) as {
          error?: string;
          paypalOrderId?: string;
          publicToken?: string;
          orderNumber?: string;
        };
        if (!res.ok || !json.paypalOrderId || !json.publicToken || !json.orderNumber) {
          throw new Error(json.error ?? "Bestellung konnte nicht gestartet werden.");
        }
        sessionRef.current = {
          publicToken: json.publicToken,
          orderNumber: json.orderNumber,
        };
        return json.paypalOrderId;
      },
      onApprove: async (data) => {
        const session = sessionRef.current;
        if (!session) {
          onInlineError("Zahlungssitzung abgelaufen. Bitte erneut versuchen.");
          return;
        }
        const res = await fetch("/api/payments/paypal/capture-order", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            paypalOrderId: data.orderID,
            publicToken: session.publicToken,
          }),
        });
        const json = (await res.json()) as { error?: string; ok?: boolean };
        if (!res.ok || !json.ok) {
          onInlineError(json.error ?? "Zahlung konnte nicht abgeschlossen werden.");
          return;
        }
        onPaid({
          publicToken: session.publicToken,
          orderNumber: session.orderNumber,
        });
      },
      onCancel: () => {
        onInlineError("Zahlung abgebrochen. Du kannst es erneut versuchen oder Barzahlung wählen.");
      },
      onError: () => {
        onInlineError(
          "Bei der Online-Zahlung ist ein Fehler aufgetreten. Bitte erneut versuchen.",
        );
      },
    });

    buttonsRef.current = buttons;
    void buttons.render(containerRef.current);

    return () => {
      buttonsRef.current?.close();
      buttonsRef.current = null;
    };
  }, [sdkReady, onInlineError, onPaid, paypalClientId]);

  return (
    <div
      className={disabled ? "pointer-events-none opacity-50" : undefined}
      aria-disabled={disabled}
    >
      <div
        ref={containerRef}
        className="min-h-[3rem] w-full max-w-full overflow-hidden [&_iframe]:max-w-full"
      />
    </div>
  );
}