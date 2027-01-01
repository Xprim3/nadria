import {restaurantProfile,type ProfileFields} from "@/lib/restaurant-profile";
import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth/admin-api";
import { firstRow, requireSql } from "@/lib/db";
import {
  canTransition,
  nextStatusForFulfillment,
  parseOrderStatus,
} from "@/lib/ordering/status";
import type { FulfillmentType } from "@/lib/ordering/types";
import {
  parseJsonObjectBody,
  readBoundedString,
  readEstimatedMinutes,
} from "@/lib/api/parse-json-object";
import { defaultAcceptEstimatedMinutes } from "@/lib/ordering/accept-estimated-minutes";
import { isUuid } from "@/lib/validate-uuid";
import { advanceOrderStatusWithPayment } from "@/lib/ordering/advance-order-status";
import { markOrderConfirmationEmailSent } from "@/lib/email/mark-confirmation-sent";
import {
  logAcceptEmailOutcome,
  sendOrderConfirmationOnAccept,
} from "@/lib/email/send-on-accept";

type Params = { params: Promise<{ id: string }> };

type PatchBody = {
  action: "accept" | "reject" | "advance";
  estimatedMinutes?: number;
  rejectionReason?: string;
  cashReceived?: boolean;
  target?: "preparing" | "ready" | "complete";
};

export async function PATCH(request: Request, { params }: Params) {
  const authResult = await requireAdminSession();
  if ("error" in authResult) return authResult.error;

  const { id } = await params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "Invalid order id." }, { status: 400 });
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid body." }, { status: 400 });
  }
  const parsedBody = parseJsonObjectBody(raw);
  if (!parsedBody.ok) {
    return NextResponse.json({ error: "Invalid body." }, { status: 400 });
  }
  const body = parsedBody.value as PatchBody;

  const sql = requireSql();
  const existing = firstRow<ProfileFields & {
    id: string;
    status: string;
    fulfillment_type: string;
    default_pickup_minutes: number | null;
    default_delivery_minutes: number | null;
    payment_method: string;
    payment_status: string | null;
    customer_name: string;
    customer_email: string | null;
    order_number: string;
    subtotal_cents: number;
    delivery_fee_cents: number;
    total_cents: number;
    confirmation_email_sent_at: string | null;
  }>(
    await sql`
      select
        r.name, r.phone, r.email, r.address_line, r.postal_code, r.city,
        o.id,
        o.status,
        o.fulfillment_type,
        o.payment_method,
        o.payment_status,
        o.customer_name,
        o.customer_email,
        o.order_number,
        o.subtotal_cents,
        o.delivery_fee_cents,
        o.total_cents,
        o.confirmation_email_sent_at,
        os.default_pickup_minutes,
        os.default_delivery_minutes
      from customer_order o
      join restaurant r on r.id = o.restaurant_id
      left join ordering_settings os on os.restaurant_id = o.restaurant_id
      where o.id = ${id}
      limit 1
    `,
  );
  if (!existing) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const current = parseOrderStatus(existing.status);
  if (!current) {
    return NextResponse.json({ error: "Invalid order state." }, { status: 409 });
  }

  const fulfillment = existing.fulfillment_type as FulfillmentType;

  if (body.action === "accept") {
    let minutes: number;
    if (body.estimatedMinutes === undefined) {
      minutes = defaultAcceptEstimatedMinutes(fulfillment, {
        default_pickup_minutes: existing.default_pickup_minutes,
        default_delivery_minutes: existing.default_delivery_minutes,
      });
    } else {
      const parsed = readEstimatedMinutes(body.estimatedMinutes);
      if (parsed === undefined) {
        return NextResponse.json(
          { error: "Invalid estimated minutes." },
          { status: 400 },
        );
      }
      minutes = parsed;
    }
    if (!canTransition(current, "preparing")) {
      return NextResponse.json({ error: "Cannot accept this order." }, { status: 409 });
    }
    const updated = firstRow<{ id: string }>(
      await sql`
        update customer_order
        set status = 'preparing',
          estimated_minutes = ${minutes},
          rejection_reason = null
        where id = ${id} and status = ${current}
          and (payment_method <> 'paypal' or payment_status in ('paid', 'partially_refunded'))
        returning id
      `,
    );
    if (!updated) {
      return NextResponse.json({ error: "Order already updated." }, { status: 409 });
    }

    try {
      const outcome = await sendOrderConfirmationOnAccept({
        restaurant:restaurantProfile(existing),
        order: {
          id: existing.id,
          customer_name: existing.customer_name,
          customer_email: existing.customer_email,
          order_number: existing.order_number,
          fulfillment_type: fulfillment,
          estimated_minutes: minutes,
          subtotal_cents: existing.subtotal_cents,
          delivery_fee_cents: existing.delivery_fee_cents,
          total_cents: existing.total_cents,
          confirmation_email_sent_at: existing.confirmation_email_sent_at,
        },
        markSent: (orderId) => markOrderConfirmationEmailSent(sql, orderId),
      });
      logAcceptEmailOutcome("order", id, outcome);
    } catch (error) {
      console.error("[email] confirmation unexpected error", {
        kind: "order",
        entityId: id,
        error: error instanceof Error ? error.message : "unknown",
      });
    }

    return NextResponse.json({ ok: true, status: "preparing" });
  }

  if (body.action === "reject") {
    const reason = readBoundedString(body.rejectionReason, 500);
    if (!reason) {
      return NextResponse.json({ error: "Rejection reason required." }, { status: 400 });
    }
    if (!canTransition(current, "cancelled")) {
      return NextResponse.json({ error: "Cannot reject this order." }, { status: 409 });
    }
    const updated = firstRow<{ id: string }>(
      await sql`
        update customer_order
        set status = 'cancelled', rejection_reason = ${reason}
        where id = ${id} and status = ${current}
        returning id
      `,
    );
    if (!updated) {
      return NextResponse.json({ error: "Order already updated." }, { status: 409 });
    }
    return NextResponse.json({ ok: true, status: "cancelled" });
  }

  if (body.action === "advance") {
    const target = body.target;
    if (!target) {
      return NextResponse.json({ error: "Missing target." }, { status: 400 });
    }
    const next = nextStatusForFulfillment(fulfillment, target);
    if (!next || !canTransition(current, next)) {
      return NextResponse.json({ error: "Invalid transition." }, { status: 409 });
    }
    const updated = await advanceOrderStatusWithPayment(sql, {
      orderId: id,
      currentStatus: current,
      nextStatus: next,
      paymentStatus: existing.payment_status,
      paymentMethod: existing.payment_method,
      cashReceived: body.cashReceived === true,
    });
    if (!updated) {
      return NextResponse.json({ error: "Order already updated." }, { status: 409 });
    }
    return NextResponse.json({ ok: true, status: next });
  }

  return NextResponse.json({ error: "Unknown action." }, { status: 400 });
}
