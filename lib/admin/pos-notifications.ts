import { receiptFulfillmentLabel } from "@/lib/admin/admin-print-receipt";
import { formatPriceCents } from "@/lib/format";
import type { AdminOrderRow } from "@/lib/ordering/admin-orders";

export type PosNotificationPermission =
  | "unsupported"
  | "default"
  | "granted"
  | "denied";

const permissionListeners = new Set<() => void>();

export function subscribePosNotificationPermission(listener: () => void): () => void {
  permissionListeners.add(listener);
  return () => {
    permissionListeners.delete(listener);
  };
}

export function notifyPosNotificationPermissionChange(): void {
  for (const listener of permissionListeners) {
    listener();
  }
}

export function posNotificationsSupported(): boolean {
  return typeof Notification !== "undefined";
}

export function getPosNotificationPermissionSnapshot(): PosNotificationPermission {
  if (!posNotificationsSupported()) {
    return "unsupported";
  }
  return readPosNotificationPermission();
}

export function readPosNotificationPermission(): PosNotificationPermission {
  if (!posNotificationsSupported()) {
    return "unsupported";
  }
  return Notification.permission as PosNotificationPermission;
}

export function formatPosOrderNotificationTitle(order: AdminOrderRow): string {
  return `New Order #${order.order_number}`;
}

export function formatPosOrdersSummaryNotificationTitle(count: number): string {
  return `New Orders (${count})`;
}

export function formatPosOrderNotificationBody(order: AdminOrderRow): string {
  const fulfillment = receiptFulfillmentLabel(order.fulfillment_type);
  const total = formatPriceCents(order.total_cents);
  return `${fulfillment} · ${total} · ${order.customer_name}`;
}

export function formatPosOrdersNotificationBody(orders: AdminOrderRow[]): string {
  if (orders.length === 1) {
    return formatPosOrderNotificationBody(orders[0]!);
  }
  const first = formatPosOrderNotificationBody(orders[0]!);
  return `${first} (+${orders.length - 1} more)`;
}

export async function requestPosNotificationPermission(): Promise<PosNotificationPermission> {
  if (!posNotificationsSupported()) {
    return "unsupported";
  }
  try {
    const result = await Notification.requestPermission();
    notifyPosNotificationPermissionChange();
    return result as PosNotificationPermission;
  } catch {
    const permission = readPosNotificationPermission();
    notifyPosNotificationPermissionChange();
    return permission;
  }
}

export function posDesktopNotificationOptions(
  options: NotificationOptions,
): NotificationOptions {
  return { ...options, silent: true };
}

export function showPosNotificationTest(): void {
  if (!posNotificationsSupported() || Notification.permission !== "granted") {
    return;
  }
  try {
    const notification = new Notification(
      "POS alerts are on",
      posDesktopNotificationOptions({
        body: "You will get a desktop alert when new orders arrive.",
        tag: "pos-alert-test",
      }),
    );
    notification.onclick = () => {
      window.focus();
      notification.close();
    };
  } catch {
    // Notification unavailable
  }
}

function attachNotificationFocus(notification: Notification): void {
  notification.onclick = () => {
    window.focus();
    notification.close();
  };
}

export function notifyPosNewPendingOrders(
  orders: AdminOrderRow[],
  options: { alertsEnabled: boolean },
): void {
  if (!options.alertsEnabled) {
    return;
  }
  if (!posNotificationsSupported() || Notification.permission !== "granted") {
    return;
  }
  if (orders.length === 0) {
    return;
  }
  try {
    if (orders.length === 1) {
      const order = orders[0]!;
      const notification = new Notification(
        formatPosOrderNotificationTitle(order),
        posDesktopNotificationOptions({
          body: formatPosOrderNotificationBody(order),
          tag: `pos-order-${order.id}`,
          requireInteraction: true,
        }),
      );
      attachNotificationFocus(notification);
      return;
    }
    const notification = new Notification(
      formatPosOrdersSummaryNotificationTitle(orders.length),
      posDesktopNotificationOptions({
        body: formatPosOrdersNotificationBody(orders),
        tag: `pos-orders-batch-${orders[0]!.id}`,
        requireInteraction: true,
      }),
    );
    attachNotificationFocus(notification);
  } catch {
    // Notification unavailable
  }
}