import { shouldClearActiveOrderForStatus } from "@/lib/ordering/active-order-storage";
import type { StoredActiveOrder } from "@/lib/ordering/active-order-storage";
import type { OrderStatus } from "@/lib/ordering/types";

export function activeOrderTrackingHref(token: string): string {
  return `/bestellung/${encodeURIComponent(token)}`;
}

export function isActiveOrderTrackingPath(pathname: string): boolean {
  return /^\/bestellung\/[^/]+$/.test(pathname);
}

/** Paths where the pill should not render (tracking page, admin). */
export function shouldHideActiveOrderPill(pathname: string): boolean {
  if (pathname.startsWith("/admin")) return true;
  return isActiveOrderTrackingPath(pathname);
}

export function isActiveOrderDismissed(
  token: string,
  sessionDismissed: boolean,
  reactDismissedToken: string | null,
): boolean {
  return reactDismissedToken === token || sessionDismissed;
}

export function shouldShowActiveOrderPill(input: {
  pathname: string;
  order: StoredActiveOrder | null;
  sessionDismissed: boolean;
  reactDismissedToken: string | null;
}): boolean {
  if (shouldHideActiveOrderPill(input.pathname)) return false;
  if (!input.order) return false;
  if (
    isActiveOrderDismissed(
      input.order.token,
      input.sessionDismissed,
      input.reactDismissedToken,
    )
  ) {
    return false;
  }
  return true;
}

/**
 * Vertical offset for the floating pill. Keep in sync with `BackToTopButton`
 * (bottom-24 + h-12 below sm, bottom-6 + h-12 from sm) and fixed bottom CTAs.
 */
export function activeOrderPillBottomClass(pathname: string): string {
  const safeBottom = "env(safe-area-inset-bottom,0px)";
  if (pathname === "/") {
    // Above MobileCtaBar (<sm) and always above scroll-to-top when visible.
    return [
      `max-sm:bottom-[calc(${safeBottom}+9.5rem)]`,
      `sm:bottom-[calc(${safeBottom}+5rem)]`,
    ].join(" ");
  }
  if (pathname === "/bestellen") {
    return `max-lg:bottom-[calc(${safeBottom}+6.5rem)] lg:bottom-6`;
  }
  return `bottom-[max(1.25rem,${safeBottom})] sm:bottom-6`;
}

export type ActiveOrderStatusCheckResult =
  | { action: "clear" }
  | { action: "keep"; status: OrderStatus }
  | { action: "ignore" };

export function evaluateActiveOrderStatusResponse(
  httpStatus: number,
  body: { status?: OrderStatus; expired?: boolean } | null,
): ActiveOrderStatusCheckResult {
  if (httpStatus === 404 || httpStatus === 410) {
    return { action: "clear" };
  }
  if (httpStatus >= 200 && httpStatus < 300 && body && typeof body.status === "string") {
    if (shouldClearActiveOrderForStatus(body.status)) {
      return { action: "clear" };
    }
    return { action: "keep", status: body.status };
  }
  return { action: "ignore" };
}