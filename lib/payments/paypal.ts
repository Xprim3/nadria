import type { PaymentStatus } from "@/lib/ordering/payment-status";

export type PayPalEnv = "sandbox" | "live";

export function getPayPalEnv(): PayPalEnv {
  const raw = process.env.PAYPAL_ENV?.trim().toLowerCase();
  if (raw === "live") return "live";
  return "sandbox";
}

export function getPayPalApiBase(env: PayPalEnv = getPayPalEnv()): string {
  return env === "live"
    ? "https://api-m.paypal.com"
    : "https://api-m.sandbox.paypal.com";
}

export function formatPayPalAmountEur(totalCents: number): string {
  if (!Number.isInteger(totalCents) || totalCents <= 0) {
    throw new Error("Invalid order total for PayPal.");
  }
  return (totalCents / 100).toFixed(2);
}

export class PayPalApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "PayPalApiError";
    this.status = status;
  }
}

/** True when capture can stay pending and rely on webhook or client retry. */
export function isTransientPayPalCaptureError(err: unknown): boolean {
  if (err instanceof PayPalApiError) {
    return err.status >= 500 || err.status === 429;
  }
  return err instanceof TypeError;
}

export function parsePayPalAmountToCents(value: string, currencyCode: string): number | null {
  if (currencyCode !== "EUR") return null;
  const normalized = value.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
  const [whole, frac = ""] = normalized.split(".");
  const centsPart = (frac + "00").slice(0, 2);
  const cents = Number(whole) * 100 + Number(centsPart);
  return Number.isSafeInteger(cents) ? cents : null;
}

export function verifyCaptureMatchesOrderTotal(input: {
  currencyCode: string;
  amountValue: string;
  totalCents: number;
}): boolean {
  const cents = parsePayPalAmountToCents(input.amountValue, input.currencyCode);
  return cents !== null && cents === input.totalCents;
}

let cachedToken: { value: string; expiresAtMs: number } | null = null;

export async function getPayPalAccessToken(
  env: PayPalEnv = getPayPalEnv(),
): Promise<string> {
  const now = Date.now();
  if (cachedToken && cachedToken.expiresAtMs > now + 30_000) {
    return cachedToken.value;
  }

  const clientId = process.env.PAYPAL_CLIENT_ID?.trim();
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    throw new Error("PayPal credentials are not configured.");
  }

  const basic = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const res = await fetch(`${getPayPalApiBase(env)}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });

  if (!res.ok) {
    throw new Error(`PayPal auth failed (${res.status}).`);
  }

  const json = (await res.json()) as {
    access_token?: string;
    expires_in?: number;
  };
  if (!json.access_token) {
    throw new Error("PayPal auth response missing token.");
  }

  const ttlSec = typeof json.expires_in === "number" ? json.expires_in : 3000;
  cachedToken = {
    value: json.access_token,
    expiresAtMs: now + ttlSec * 1000,
  };
  return json.access_token;
}

export type CreatePayPalOrderInput = {
  totalCents: number;
  orderId: string;
  orderNumber: string;
};

export async function createPayPalCheckoutOrder(
  input: CreatePayPalOrderInput,
): Promise<{ id: string }> {
  const token = await getPayPalAccessToken();
  const env = getPayPalEnv();
  const amount = formatPayPalAmountEur(input.totalCents);

  const res = await fetch(`${getPayPalApiBase(env)}/v2/checkout/orders`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
    body: JSON.stringify({
      intent: "CAPTURE",
      purchase_units: [
        {
          amount: {
            currency_code: "EUR",
            value: amount,
          },
          custom_id: input.orderId,
          invoice_id: input.orderNumber,
        },
      ],
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`PayPal create order failed (${res.status}): ${text.slice(0, 240)}`);
  }

  const json = (await res.json()) as { id?: string };
  if (!json.id) {
    throw new Error("PayPal create order response missing id.");
  }
  return { id: json.id };
}

export type PayPalCaptureResult = {
  captureId: string;
  currencyCode: string;
  amountValue: string;
  status: string;
};

export async function capturePayPalOrder(
  paypalOrderId: string,
): Promise<PayPalCaptureResult> {
  const token = await getPayPalAccessToken();
  const env = getPayPalEnv();

  const res = await fetch(
    `${getPayPalApiBase(env)}/v2/checkout/orders/${encodeURIComponent(paypalOrderId)}/capture`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    },
  );

  if (!res.ok) {
    const text = await res.text();
    throw new PayPalApiError(
      `PayPal capture failed (${res.status}): ${text.slice(0, 240)}`,
      res.status,
    );
  }

  const json = (await res.json()) as {
    status?: string;
    purchase_units?: Array<{
      payments?: {
        captures?: Array<{
          id?: string;
          status?: string;
          amount?: { currency_code?: string; value?: string };
        }>;
      };
    }>;
  };

  const capture = json.purchase_units?.[0]?.payments?.captures?.[0];
  if (!capture?.id || !capture.amount?.currency_code || !capture.amount.value) {
    throw new Error("PayPal capture response incomplete.");
  }

  return {
    captureId: capture.id,
    currencyCode: capture.amount.currency_code,
    amountValue: capture.amount.value,
    status: capture.status ?? json.status ?? "",
  };
}

export type PayPalWebhookHeaders = {
  transmissionId: string;
  transmissionTime: string;
  transmissionSig: string;
  certUrl: string;
  authAlgo: string;
};

export function readPayPalWebhookHeaders(request: Request): PayPalWebhookHeaders | null {
  const transmissionId = request.headers.get("paypal-transmission-id");
  const transmissionTime = request.headers.get("paypal-transmission-time");
  const transmissionSig = request.headers.get("paypal-transmission-sig");
  const certUrl = request.headers.get("paypal-cert-url");
  const authAlgo = request.headers.get("paypal-auth-algo");
  if (
    !transmissionId ||
    !transmissionTime ||
    !transmissionSig ||
    !certUrl ||
    !authAlgo
  ) {
    return null;
  }
  return {
    transmissionId,
    transmissionTime,
    transmissionSig,
    certUrl,
    authAlgo,
  };
}

export async function verifyPayPalWebhookSignature(
  headers: PayPalWebhookHeaders,
  rawBody: string,
): Promise<boolean> {
  const webhookId = process.env.PAYPAL_WEBHOOK_ID?.trim();
  if (!webhookId) return false;

  const token = await getPayPalAccessToken();
  const env = getPayPalEnv();

  const res = await fetch(
    `${getPayPalApiBase(env)}/v1/notifications/verify-webhook-signature`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        auth_algo: headers.authAlgo,
        cert_url: headers.certUrl,
        transmission_id: headers.transmissionId,
        transmission_sig: headers.transmissionSig,
        transmission_time: headers.transmissionTime,
        webhook_id: webhookId,
        webhook_event: JSON.parse(rawBody),
      }),
    },
  );

  if (!res.ok) return false;
  const json = (await res.json()) as { verification_status?: string };
  return json.verification_status === "SUCCESS";
}

export type PayPalWebhookEvent = {
  id: string;
  event_type: string;
  resource?: {
    id?: string;
    status?: string;
    amount?: { currency_code?: string; value?: string };
    supplementary_data?: {
      related_ids?: { order_id?: string; capture_id?: string };
    };
    custom_id?: string;
  };
};

export function paymentStatusFromRefund(
  totalCents: number,
  refundedCents: number,
): PaymentStatus {
  if (refundedCents <= 0) return "paid";
  if (refundedCents >= totalCents) return "refunded";
  return "partially_refunded";
}