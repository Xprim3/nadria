import { isAdminOrdersBoardActiveStatus } from "@/lib/admin/admin-orders-board-filter";
import type { AdminOrderRow } from "@/lib/ordering/admin-orders";

/**
 * Parses the trailing daily sequence from an order number such as ADR-20261220-005.
 * Used for diagnostics only; the admin UI queue label does not use this value.
 */
export function parseAdminOrderSequentialNumber(orderNumber: string): number | null {
  const adrMatch = orderNumber.match(/-(\d{1,})$/);
  if (!adrMatch) return null;
  const value = Number.parseInt(adrMatch[1], 10);
  return Number.isFinite(value) && value > 0 ? value : null;
}

function compareAdminOrdersChronologically(a: AdminOrderRow, b: AdminOrderRow): number {
  const byCreated = a.created_at.localeCompare(b.created_at);
  if (byCreated !== 0) return byCreated;
  return a.id.localeCompare(b.id);
}

/**
 * Assigns active-queue display numbers (#1, #2, ...) among non-terminal orders only.
 * Oldest active order by `created_at` gets #1.
 */
export function buildAdminOrderActiveDisplayNumberById(
  orders: AdminOrderRow[],
): Map<string, number> {
  const active = orders.filter(isAdminOrdersBoardActiveStatus);
  active.sort(compareAdminOrdersChronologically);
  const map = new Map<string, number>();
  for (let index = 0; index < active.length; index += 1) {
    map.set(active[index]!.id, index + 1);
  }
  return map;
}

/** Formats the short POS queue prefix, or null when the order is not in the active queue. */
export function formatAdminOrderQueueDisplayLabel(
  displayNumber: number | null | undefined,
): string | null {
  if (displayNumber == null || displayNumber < 1) return null;
  return `#${displayNumber}`;
}