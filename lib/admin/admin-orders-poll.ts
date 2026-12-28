import type { AdminOrderRow } from "@/lib/ordering/admin-orders";
import { adminPendingCountsTowardAlert } from "@/lib/ordering/payment-status";

export type AdminOrdersApiResponse = {
  orders: AdminOrderRow[];
  pendingCount: number;
};

export async function fetchAdminOrders(): Promise<
  { ok: true; data: AdminOrdersApiResponse } | { ok: false }
> {
  try {
    const res = await fetch("/api/admin/orders", { cache: "no-store", signal: AbortSignal.timeout(15000) });
    if (!res.ok) return { ok: false };
    const data = (await res.json()) as AdminOrdersApiResponse;
    return { ok: true, data };
  } catch {
    return { ok: false };
  }
}

export type PendingChimeState = {
  seenPendingIds: Set<string>;
  bootstrapped: boolean;
};

export function createPendingChimeState(): PendingChimeState {
  return { seenPendingIds: new Set(), bootstrapped: false };
}

export function detectNewPendingOrders(
  orders: AdminOrderRow[],
  state: PendingChimeState,
): AdminOrderRow[] {
  const newlyArrived: AdminOrderRow[] = [];
  for (const order of orders) {
    if (
      !adminPendingCountsTowardAlert({
        status: order.status,
        payment_method: order.payment_method,
        payment_status: order.payment_status ?? null,
      })
    ) {
      continue;
    }
    if (state.seenPendingIds.has(order.id)) continue;
    state.seenPendingIds.add(order.id);
    if (state.bootstrapped) {
      newlyArrived.push(order);
    }
  }
  state.bootstrapped = true;
  return newlyArrived;
}

export function processNewPendingForChime(
  orders: AdminOrderRow[],
  state: PendingChimeState,
  soundOn: boolean,
  playChime: () => void | Promise<void>,
): AdminOrderRow[] {
  const newlyArrived = detectNewPendingOrders(orders, state);
  if (soundOn && newlyArrived.length > 0) {
    void playChime();
  }
  return newlyArrived;
}

export async function patchAdminOrder(
  id: string,
  body: Record<string, unknown>,
): Promise<
  | { ok: true }
  | { ok: false; status: number; conflict: boolean }
> {
  const res = await fetch(`/api/admin/orders/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (res.ok) return { ok: true };
  return { ok: false, status: res.status, conflict: res.status === 409 };
}