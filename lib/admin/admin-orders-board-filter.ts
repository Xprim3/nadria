import { adminStatusGroup } from "@/lib/ordering/status";
import type { AdminOrderRow } from "@/lib/ordering/admin-orders";

export type AdminOrdersBoardStatusFilter =
  | "all"
  | "pending"
  | "active"
  | "completed";

export function isAdminOrdersBoardActiveStatus(order: AdminOrderRow): boolean {
  const group = adminStatusGroup(order.status);
  return group === "pending" || group === "active";
}

export function filterAdminOrdersBoardByStatus(
  orders: AdminOrderRow[],
  filter: AdminOrdersBoardStatusFilter,
): AdminOrderRow[] {
  switch (filter) {
    case "pending":
      return orders.filter((order) => adminStatusGroup(order.status) === "pending");
    case "active":
      return orders.filter((order) => adminStatusGroup(order.status) === "active");
    case "completed":
      return orders.filter((order) => adminStatusGroup(order.status) === "done");
    case "all":
      return orders.filter(isAdminOrdersBoardActiveStatus);
    default: {
      const _exhaustive: never = filter;
      return _exhaustive;
    }
  }
}

export function partitionAdminOrdersBoardByStatus(orders: AdminOrderRow[]) {
  const pending: AdminOrderRow[] = [];
  const active: AdminOrderRow[] = [];
  const done: AdminOrderRow[] = [];
  for (const order of orders) {
    const group = adminStatusGroup(order.status);
    if (group === "pending") pending.push(order);
    else if (group === "active") active.push(order);
    else done.push(order);
  }
  return {
    pending,
    active,
    done,
    allActive: [...pending, ...active],
  };
}

export function adminOrdersBoardActiveCount(orders: AdminOrderRow[]): number {
  return orders.filter(isAdminOrdersBoardActiveStatus).length;
}