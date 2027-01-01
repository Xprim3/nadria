import type { RestaurantProfile } from "@/lib/restaurant-profile";
import { buildOrderConfirmationEmail } from "@/lib/email/order-confirmation";
import { buildReservationConfirmationEmail } from "@/lib/email/reservation-confirmation";
import {
  isValidCustomerEmail,
  normalizeCustomerEmail,
} from "@/lib/email/is-valid-customer-email";
import {
  sendEmailWithResend,
  type SendEmailFn,
} from "@/lib/email/send-email";
import type { FulfillmentType } from "@/lib/ordering/types";

export type AcceptEmailOutcome =
  | { status: "sent"; emailId: string }
  | {
      status: "skipped";
      reason: "no_email" | "already_sent" | "not_accept_transition";
    }
  | { status: "failed"; error: string };

export type ReservationAcceptEmailRow = {
  id: string;
  customer_name: string;
  customer_email: string | null;
  reservation_number: string;
  reservation_date: string;
  reservation_time: string;
  party_size: number;
  confirmation_email_sent_at: string | null;
};

export type OrderAcceptEmailRow = {
  id: string;
  customer_name: string;
  customer_email: string | null;
  order_number: string;
  fulfillment_type: FulfillmentType;
  estimated_minutes: number | null;
  subtotal_cents: number;
  delivery_fee_cents: number;
  total_cents: number;
  confirmation_email_sent_at: string | null;
};

export type MarkConfirmationEmailSentFn = (
  id: string,
) => Promise<boolean>;

/**
 * Send reservation confirmation only on transition into confirmed,
 * when a valid email exists and we have not already sent.
 */
export async function sendReservationConfirmationOnAccept(params: {
  previousStatus: string;
  nextStatus: string;
  reservation: ReservationAcceptEmailRow;
  restaurant?:RestaurantProfile;
  sendEmail?: SendEmailFn;
  markSent?: MarkConfirmationEmailSentFn;
}): Promise<AcceptEmailOutcome> {
  if (params.nextStatus !== "confirmed" || params.previousStatus === "confirmed") {
    return { status: "skipped", reason: "not_accept_transition" };
  }
  if (params.reservation.confirmation_email_sent_at) {
    return { status: "skipped", reason: "already_sent" };
  }
  if (!isValidCustomerEmail(params.reservation.customer_email)) {
    return { status: "skipped", reason: "no_email" };
  }

  const built = buildReservationConfirmationEmail({
    restaurant:params.restaurant,
    customerName: params.reservation.customer_name,
    reservationNumber: params.reservation.reservation_number,
    reservationDate: String(params.reservation.reservation_date),
    reservationTime: String(params.reservation.reservation_time),
    partySize: params.reservation.party_size,
  });

  const send = params.sendEmail ?? sendEmailWithResend;
  let result;
  try {
    result = await send({
      to: normalizeCustomerEmail(params.reservation.customer_email),
      subject: built.subject,
      html: built.html,
      text: built.text,
      idempotencyKey: `reservation-confirmation/${params.reservation.id}`,
    });
  } catch (error) {
    return {
      status: "failed",
      error: error instanceof Error ? error.message : "Email send failed.",
    };
  }

  if (!result.ok) {
    return { status: "failed", error: result.error };
  }

  if (params.markSent) {
    try {
      await params.markSent(params.reservation.id);
    } catch (error) {
      return {
        status: "failed",
        error:
          error instanceof Error
            ? error.message
            : "Failed to mark confirmation email sent.",
      };
    }
  }

  return { status: "sent", emailId: result.id };
}

/**
 * Send order confirmation after a successful accept (pending -> preparing).
 */
export async function sendOrderConfirmationOnAccept(params: {
  order: OrderAcceptEmailRow;
  restaurant?:RestaurantProfile;
  sendEmail?: SendEmailFn;
  markSent?: MarkConfirmationEmailSentFn;
}): Promise<AcceptEmailOutcome> {
  if (params.order.confirmation_email_sent_at) {
    return { status: "skipped", reason: "already_sent" };
  }
  if (!isValidCustomerEmail(params.order.customer_email)) {
    return { status: "skipped", reason: "no_email" };
  }

  const built = buildOrderConfirmationEmail({
    restaurant:params.restaurant,
    customerName: params.order.customer_name,
    orderNumber: params.order.order_number,
    fulfillmentType: params.order.fulfillment_type,
    estimatedMinutes: params.order.estimated_minutes,
    subtotalCents: params.order.subtotal_cents,
    deliveryFeeCents: params.order.delivery_fee_cents,
    totalCents: params.order.total_cents,
  });

  const send = params.sendEmail ?? sendEmailWithResend;
  let result;
  try {
    result = await send({
      to: normalizeCustomerEmail(params.order.customer_email),
      subject: built.subject,
      html: built.html,
      text: built.text,
      idempotencyKey: `order-confirmation/${params.order.id}`,
    });
  } catch (error) {
    return {
      status: "failed",
      error: error instanceof Error ? error.message : "Email send failed.",
    };
  }

  if (!result.ok) {
    return { status: "failed", error: result.error };
  }

  if (params.markSent) {
    try {
      await params.markSent(params.order.id);
    } catch (error) {
      return {
        status: "failed",
        error:
          error instanceof Error
            ? error.message
            : "Failed to mark confirmation email sent.",
      };
    }
  }

  return { status: "sent", emailId: result.id };
}

/** Log accept-email outcome without secrets or full message bodies. */
export function logAcceptEmailOutcome(
  kind: "reservation" | "order",
  entityId: string,
  outcome: AcceptEmailOutcome,
): void {
  if (outcome.status === "sent") {
    console.info("[email] confirmation sent", {
      kind,
      entityId,
      emailId: outcome.emailId,
    });
    return;
  }
  if (outcome.status === "skipped") {
    console.info("[email] confirmation skipped", {
      kind,
      entityId,
      reason: outcome.reason,
    });
    return;
  }
  console.error("[email] confirmation failed", {
    kind,
    entityId,
    error: outcome.error,
  });
}
