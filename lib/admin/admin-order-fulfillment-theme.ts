import type { FulfillmentType, OrderStatus } from "@/lib/ordering/types";

export type AdminOrderFulfillmentTheme = {
  accentBarClass: string;
  headlineClass: string;
  drawerHeaderClass: string;
};

export function adminOrderFulfillmentTheme(
  fulfillment: FulfillmentType,
): AdminOrderFulfillmentTheme {
  switch (fulfillment) {
    case "pickup":
      return {
        accentBarClass: "bg-fulfillment-pickup-accent",
        headlineClass: "text-fulfillment-pickup-label",
        drawerHeaderClass:
          "bg-fulfillment-pickup-header text-fulfillment-pickup-header-fg",
      };
    case "delivery":
      return {
        accentBarClass: "bg-fulfillment-delivery-accent",
        headlineClass: "text-fulfillment-delivery-label",
        drawerHeaderClass:
          "bg-fulfillment-delivery-header text-fulfillment-delivery-header-fg",
      };
    default: {
      const _exhaustive: never = fulfillment;
      return _exhaustive;
    }
  }
}

/** Drawer top bar: amber when pending, otherwise pickup/delivery brand header. */
export function adminOrderDrawerHeaderClass(
  fulfillment: FulfillmentType,
  status: OrderStatus,
): string {
  if (status === "pending") {
    return "bg-status-warning-border text-status-warning-text";
  }
  return adminOrderFulfillmentTheme(fulfillment).drawerHeaderClass;
}