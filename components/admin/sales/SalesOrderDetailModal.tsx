"use client";
import { AdminSheet } from "@/components/admin/ui/AdminSheet";

import { useEffect, useState } from "react";
import { AdminPrintReceipt } from "@/components/admin/AdminOrderCard";
import {
  AdminButton,
  AdminNoteBlock,
  AdminOrderStatusPill,
} from "@/components/admin/AdminUi";
import { formatPriceCents } from "@/lib/format";
import { formatOrderPlacedBerlin } from "@/lib/admin/order-time";
import {
  formatModifierLine,
  orderItemLineTotalCents,
  receiptFulfillmentLabel,
  receiptPaymentLabel,
  receiptRequestedTimeLabel,
} from "@/lib/admin/admin-print-receipt";
import { formatAdminDeliveryAddress } from "@/lib/ordering/format-admin-delivery";
import type { AdminOrderRow } from "@/lib/ordering/admin-orders";
import type { OrderStatus } from "@/lib/ordering/types";
import { startAdminReceiptPrintSession } from "@/lib/admin/admin-receipt-print-session";
import {
  salesPaymentStatusLabel,
  salesPaymentStatusVariant,
} from "@/lib/admin/sales/payment-display";
import { AdminBadge } from "@/components/admin/ui/AdminBadge";

type DetailResponse = {
  order: Record<string, unknown>;
  items: {
    id: string;
    name_snapshot: string;
    item_number_snapshot: string | null;
    unit_price_cents: number;
    quantity: number;
    item_notes: string | null;
    modifiers: {
      group_name_snapshot: string;
      option_name_snapshot: string;
      price_cents_snapshot: number;
    }[];
  }[];
};

function toAdminOrderRow(data: DetailResponse): AdminOrderRow {
  const o = data.order;
  return {
    id: String(o.id),
    order_number: String(o.order_number),
    status: o.status as OrderStatus,
    fulfillment_type: o.fulfillment_type as "pickup" | "delivery",
    requested_time_type: String(o.requested_time_type),
    requested_for: (o.requested_for as string | null) ?? null,
    customer_name: String(o.customer_name),
    customer_phone: String(o.customer_phone),
    customer_email: (o.customer_email as string | null) ?? null,
    delivery_street: (o.delivery_street as string | null) ?? null,
    delivery_house_number: (o.delivery_house_number as string | null) ?? null,
    delivery_postal_code: (o.delivery_postal_code as string | null) ?? null,
    delivery_city: (o.delivery_city as string | null) ?? null,
    delivery_floor_notes: (o.delivery_floor_notes as string | null) ?? null,
    delivery_zone_name: (o.delivery_zone_name as string | null) ?? null,
    payment_method: String(o.payment_method),
    payment_status: (o.payment_status as string | null) ?? null,
    subtotal_cents: Number(o.subtotal_cents),
    delivery_fee_cents: Number(o.delivery_fee_cents),
    total_cents: Number(o.total_cents),
    customer_notes: (o.customer_notes as string | null) ?? null,
    estimated_minutes:
      o.estimated_minutes === null || o.estimated_minutes === undefined
        ? null
        : Number(o.estimated_minutes),
    rejection_reason: (o.rejection_reason as string | null) ?? null,
    created_at: String(o.created_at),
    updated_at: String(o.updated_at),
    items: data.items.map((item) => ({
      id: item.id,
      name_snapshot: item.name_snapshot,
      item_number_snapshot: item.item_number_snapshot,
      unit_price_cents: item.unit_price_cents,
      vat_rate_snapshot: 0,
      quantity: item.quantity,
      item_notes: item.item_notes,
      modifiers: item.modifiers,
    })),
  };
}

export function SalesOrderDetailModal({
  orderId,
  onClose,
}: {
  orderId: string | null;
  onClose: () => void;
}) {
  const open = Boolean(orderId);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<AdminOrderRow | null>(null);
  const [printSessionKey, setPrintSessionKey] = useState(0);

  useEffect(() => {
    if (!orderId) return;
    let cancelled = false;
    const run = () => {
      setLoading(true);
      setError(null);
      void (async () => {
        try {
          const res = await fetch(`/api/admin/sales/orders/${orderId}`, {
            cache: "no-store",
          });
          if (!res.ok) {
            if (!cancelled) setError("Could not load order details.");
            return;
          }
          const json = (await res.json()) as DetailResponse;
          if (!cancelled) setOrder(toAdminOrderRow(json));
        } catch {
          if (!cancelled) setError("Could not load order details.");
        } finally {
          if (!cancelled) setLoading(false);
        }
      })();
    };
    const boot = window.setTimeout(run, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(boot);
    };
  }, [orderId]);

  const handlePrint = () => {
    startAdminReceiptPrintSession();
    setPrintSessionKey((k) => k + 1);
  };

  return (
  <>
    <AdminSheet
      open={open}
      title={order ? `Order ${order.order_number}` : "Order details"}
      description={
        order
          ? `Placed ${formatOrderPlacedBerlin(order.created_at)} (Berlin time)`
          : undefined
      }
      onClose={onClose}
      footer={
        <>
          <AdminButton variant="secondary" type="button" onClick={onClose}>
            Close
          </AdminButton>
          <AdminButton
            variant="primary"
            type="button"
            onClick={handlePrint}
            disabled={!order}
          >
            Print receipt
          </AdminButton>
        </>
      }
    >
      {loading ? (
        <p className="text-admin-body text-ink-muted">Loading…</p>
      ) : null}
      {error ? <p className="text-admin-body text-status-danger-text">{error}</p> : null}
      {order ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <AdminOrderStatusPill status={order.status} />
            <AdminBadge variant="brand">
              {receiptFulfillmentLabel(order.fulfillment_type)}
            </AdminBadge>
            <AdminBadge
              variant={salesPaymentStatusVariant(
                order.payment_method,
                order.payment_status,
              )}
            >
              {salesPaymentStatusLabel(order.payment_method, order.payment_status)}
            </AdminBadge>
          </div>
          <dl className="grid gap-2 text-admin-body sm:grid-cols-2">
            <div>
              <dt className="text-admin-caption font-medium text-ink-muted">Customer</dt>
              <dd className="font-medium text-ink">{order.customer_name}</dd>
              <dd className="text-ink-muted admin-tabular">{order.customer_phone}</dd>
            </div>
            <div>
              <dt className="text-admin-caption font-medium text-ink-muted">Payment</dt>
              <dd className="text-ink">
                {receiptPaymentLabel(order.payment_method, order.payment_status)}
              </dd>
            </div>
            <div>
              <dt className="text-admin-caption font-medium text-ink-muted">Requested time</dt>
              <dd className="text-ink">{receiptRequestedTimeLabel(order)}</dd>
            </div>
            <div>
              <dt className="text-admin-caption font-medium text-ink-muted">Total</dt>
              <dd className="font-semibold text-ink admin-tabular">
                {formatPriceCents(order.total_cents)}
              </dd>
            </div>
          </dl>
          {order.fulfillment_type === "delivery" ? (
            <p className="text-admin-body text-ink-muted">
              {formatAdminDeliveryAddress(order)}
            </p>
          ) : null}
          {order.customer_notes ? (
            <AdminNoteBlock>
              <span className="font-medium text-ink">Note:</span> {order.customer_notes}
            </AdminNoteBlock>
          ) : null}
          <ul className="divide-y divide-border rounded-control border border-border">
            {order.items.map((item) => (
              <li key={item.id} className="px-3 py-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-ink">
                      {item.quantity}× {item.name_snapshot}
                    </p>
                    {item.modifiers.map((mod, i) => (
                      <p key={i} className="text-admin-caption text-ink-muted">
                        {formatModifierLine(mod)}
                      </p>
                    ))}
                    {item.item_notes ? (
                      <p className="mt-1 text-admin-caption text-ink-muted">{item.item_notes}</p>
                    ) : null}
                  </div>
                  <p className="shrink-0 font-medium text-ink admin-tabular">
                    {formatPriceCents(orderItemLineTotalCents(item))}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </AdminSheet>
    {order ? (
      <AdminPrintReceipt order={order} printSessionKey={printSessionKey} />
    ) : null}
  </>
  );
}