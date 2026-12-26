import type { FulfillmentType, OrderStatus } from "@/lib/ordering/types";

export type AdminOrderItemModifier = {
  group_name_snapshot: string;
  option_name_snapshot: string;
  price_cents_snapshot: number;
};

export type AdminOrderItem = {
  id: string;
  name_snapshot: string;
  item_number_snapshot: string | null;
  unit_price_cents: number;
  vat_rate_snapshot: number;
  quantity: number;
  item_notes: string | null;
  modifiers: AdminOrderItemModifier[];
};

export type AdminOrderRow = {
  id: string;
  order_number: string;
  status: OrderStatus;
  fulfillment_type: FulfillmentType;
  requested_time_type: string;
  requested_for: string | null;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  delivery_street: string | null;
  delivery_house_number: string | null;
  delivery_postal_code: string | null;
  delivery_city: string | null;
  delivery_floor_notes: string | null;
  delivery_zone_name: string | null;
  payment_method: string;
  payment_status?: string | null;
  refunded_cents?: number | null;
  subtotal_cents: number;
  delivery_fee_cents: number;
  total_cents: number;
  customer_notes: string | null;
  estimated_minutes: number | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
  items: AdminOrderItem[];
};

export function isTodayInBerlin(iso: string) {
  const fmt = (d: Date) =>
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Europe/Berlin",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(d);
  return fmt(new Date(iso)) === fmt(new Date());
}