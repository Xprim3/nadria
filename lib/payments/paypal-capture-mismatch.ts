export type PayPalCaptureAmountMismatchAudit = {
  orderId: string;
  orderNumber: string | null;
  paypalOrderId: string | null;
  paypalCaptureId: string;
  expectedCents: number;
  capturedCents: number | null;
  capturedCurrency: string;
};

export function logPayPalCaptureAmountMismatch(
  audit: PayPalCaptureAmountMismatchAudit,
): void {
  console.error({
    event: "paypal_capture_amount_mismatch",
    orderId: audit.orderId,
    orderNumber: audit.orderNumber,
    paypalOrderId: audit.paypalOrderId,
    paypalCaptureId: audit.paypalCaptureId,
    expectedCents: audit.expectedCents,
    capturedCents: audit.capturedCents,
    capturedCurrency: audit.capturedCurrency,
  });
}