import type { AdminOrderRow } from "@/lib/ordering/admin-orders";

export type AdminOrderPatchResult =
  | { ok: true }
  | { ok: false; status: number; conflict: boolean };

export function shouldPromptPrintAfterSuccessfulPatch(
  body: Record<string, unknown>,
  result: AdminOrderPatchResult,
): boolean {
  return result.ok === true && body.action === "accept";
}

export function orderForPrintAfterAccept(
  orders: AdminOrderRow[],
  orderId: string,
): AdminOrderRow | null {
  return orders.find((o) => o.id === orderId) ?? null;
}