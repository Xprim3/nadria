import type { VatRate } from "@/lib/ordering/validation";

export type FulfillmentType = "pickup" | "delivery";

export type CashPaymentMethod = "cash_pickup" | "cash_delivery";

export type OnlinePaymentMethod = "online_pickup" | "online_delivery";

/** Wire payment methods accepted by checkout / payment APIs. */
export type PaymentMethod = CashPaymentMethod | OnlinePaymentMethod;

export type CheckoutPaymentMode = "cash" | "online";

export type RequestedTimeType = "asap" | "scheduled";

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "preparing"
  | "ready"
  | "out_for_delivery"
  | "completed"
  | "cancelled";

export type CartModifierSelection = {
  optionId: string;
};

export type CartLineInput = {
  menuItemId: string;
  quantity: number;
  note?: string;
  modifiers: CartModifierSelection[];
};

export type PricedModifierLine = {
  groupId: string;
  groupName: string;
  optionId: string;
  optionName: string;
  priceCents: number;
};

export type PricedCartLine = {
  menuItemId: string;
  itemNumber: string | null;
  name: string;
  vatRate: VatRate;
  quantity: number;
  note: string | null;
  unitBaseCents: number;
  modifiers: PricedModifierLine[];
  unitTotalCents: number;
  lineTotalCents: number;
};

export type PriceBreakdown = {
  lines: PricedCartLine[];
  subtotalCents: number;
  deliveryFeeCents: number;
  totalCents: number;
  effectiveMinOrderCents: number;
  minOrderMet: boolean;
};

export type PlaceOrderInput = {
  fulfillmentType: FulfillmentType;
  paymentMethod: PaymentMethod;
  requestedTimeType: RequestedTimeType;
  requestedForIso?: string | null;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  customerNotes?: string | null;
  deliveryZoneId?: string | null;
  deliveryStreet?: string | null;
  deliveryHouseNumber?: string | null;
  deliveryPostalCode?: string | null;
  deliveryCity?: string | null;
  deliveryFloorNotes?: string | null;
  lines: CartLineInput[];
  honeypot?: string | null;
};