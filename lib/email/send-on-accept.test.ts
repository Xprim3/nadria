import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  sendOrderConfirmationOnAccept,
  sendReservationConfirmationOnAccept,
  type OrderAcceptEmailRow,
  type ReservationAcceptEmailRow,
} from "@/lib/email/send-on-accept";
import type { OutboundEmail, SendEmailOutcome } from "@/lib/email/send-email";

const reservationBase: ReservationAcceptEmailRow = {
  id: "11111111-1111-4111-8111-111111111111",
  customer_name: "Anna Müller",
  customer_email: "anna@example.com",
  reservation_number: "R-1001",
  reservation_date: "2026-12-28",
  reservation_time: "19:30:00",
  party_size: 4,
  confirmation_email_sent_at: null,
};

const orderBase: OrderAcceptEmailRow = {
  id: "22222222-2222-4222-8222-222222222222",
  customer_name: "Max Schmidt",
  customer_email: "max@example.com",
  order_number: "A-42",
  fulfillment_type: "delivery",
  estimated_minutes: 45,
  subtotal_cents: 2490,
  delivery_fee_cents: 250,
  total_cents: 2740,
  confirmation_email_sent_at: null,
};

function mockSend(outcome: SendEmailOutcome) {
  const calls: OutboundEmail[] = [];
  const sendEmail = async (message: OutboundEmail) => {
    calls.push(message);
    return outcome;
  };
  return { sendEmail, calls };
}

describe("sendReservationConfirmationOnAccept", () => {
  it("sends on transition to confirmed when email is present", async () => {
    const { sendEmail, calls } = mockSend({ ok: true, id: "re_res_1" });
    const marked: string[] = [];
    const outcome = await sendReservationConfirmationOnAccept({
      previousStatus: "pending",
      nextStatus: "confirmed",
      reservation: reservationBase,
      sendEmail,
      markSent: async (id) => {
        marked.push(id);
        return true;
      },
    });

    assert.deepEqual(outcome, { status: "sent", emailId: "re_res_1" });
    assert.equal(calls.length, 1);
    assert.equal(calls[0]?.to, "anna@example.com");
    assert.match(calls[0]?.subject ?? "", /Reservierung/);
    assert.match(calls[0]?.text ?? "", /Anna Müller/);
    assert.match(calls[0]?.text ?? "", /4 Personen/);
    assert.match(calls[0]?.text ?? "", /R-1001/);
    assert.equal(
      calls[0]?.idempotencyKey,
      "reservation-confirmation/11111111-1111-4111-8111-111111111111",
    );
    assert.deepEqual(marked, [reservationBase.id]);
  });

  it("skips when no customer email is stored", async () => {
    const { sendEmail, calls } = mockSend({ ok: true, id: "re_res_1" });
    const outcome = await sendReservationConfirmationOnAccept({
      previousStatus: "pending",
      nextStatus: "confirmed",
      reservation: { ...reservationBase, customer_email: null },
      sendEmail,
    });
    assert.deepEqual(outcome, { status: "skipped", reason: "no_email" });
    assert.equal(calls.length, 0);
  });

  it("skips duplicate send when already marked sent", async () => {
    const { sendEmail, calls } = mockSend({ ok: true, id: "re_res_1" });
    const outcome = await sendReservationConfirmationOnAccept({
      previousStatus: "pending",
      nextStatus: "confirmed",
      reservation: {
        ...reservationBase,
        confirmation_email_sent_at: "2026-12-27T10:00:00.000Z",
      },
      sendEmail,
    });
    assert.deepEqual(outcome, { status: "skipped", reason: "already_sent" });
    assert.equal(calls.length, 0);
  });

  it("skips when status is confirmed again without a transition", async () => {
    const { sendEmail, calls } = mockSend({ ok: true, id: "re_res_1" });
    const outcome = await sendReservationConfirmationOnAccept({
      previousStatus: "confirmed",
      nextStatus: "confirmed",
      reservation: reservationBase,
      sendEmail,
    });
    assert.deepEqual(outcome, {
      status: "skipped",
      reason: "not_accept_transition",
    });
    assert.equal(calls.length, 0);
  });

  it("returns failed without marking sent when email send fails", async () => {
    const { sendEmail, calls } = mockSend({
      ok: false,
      error: "domain not verified",
    });
    const marked: string[] = [];
    const outcome = await sendReservationConfirmationOnAccept({
      previousStatus: "pending",
      nextStatus: "confirmed",
      reservation: reservationBase,
      sendEmail,
      markSent: async (id) => {
        marked.push(id);
        return true;
      },
    });
    assert.deepEqual(outcome, {
      status: "failed",
      error: "domain not verified",
    });
    assert.equal(calls.length, 1);
    assert.deepEqual(marked, []);
  });
});

describe("sendOrderConfirmationOnAccept", () => {
  it("sends on accept when email is present", async () => {
    const { sendEmail, calls } = mockSend({ ok: true, id: "re_ord_1" });
    const marked: string[] = [];
    const outcome = await sendOrderConfirmationOnAccept({
      order: orderBase,
      sendEmail,
      markSent: async (id) => {
        marked.push(id);
        return true;
      },
    });

    assert.deepEqual(outcome, { status: "sent", emailId: "re_ord_1" });
    assert.equal(calls.length, 1);
    assert.equal(calls[0]?.to, "max@example.com");
    assert.match(calls[0]?.subject ?? "", /Bestellung/);
    assert.match(calls[0]?.text ?? "", /A-42/);
    assert.match(calls[0]?.text ?? "", /Lieferung/);
    assert.match(calls[0]?.text ?? "", /45 Minuten/);
    assert.match(calls[0]?.text ?? "", /27,40/);
    assert.equal(
      calls[0]?.idempotencyKey,
      "order-confirmation/22222222-2222-4222-8222-222222222222",
    );
    assert.deepEqual(marked, [orderBase.id]);
  });

  it("skips when no customer email is stored", async () => {
    const { sendEmail, calls } = mockSend({ ok: true, id: "re_ord_1" });
    const outcome = await sendOrderConfirmationOnAccept({
      order: { ...orderBase, customer_email: "not-an-email" },
      sendEmail,
    });
    assert.deepEqual(outcome, { status: "skipped", reason: "no_email" });
    assert.equal(calls.length, 0);
  });

  it("skips duplicate send when already marked sent", async () => {
    const { sendEmail, calls } = mockSend({ ok: true, id: "re_ord_1" });
    const outcome = await sendOrderConfirmationOnAccept({
      order: {
        ...orderBase,
        confirmation_email_sent_at: "2026-12-27T10:00:00.000Z",
      },
      sendEmail,
    });
    assert.deepEqual(outcome, { status: "skipped", reason: "already_sent" });
    assert.equal(calls.length, 0);
  });

  it("returns failed without marking sent when email send fails", async () => {
    const { sendEmail } = mockSend({
      ok: false,
      error: "temporary upstream error",
    });
    const marked: string[] = [];
    const outcome = await sendOrderConfirmationOnAccept({
      order: orderBase,
      sendEmail,
      markSent: async (id) => {
        marked.push(id);
        return true;
      },
    });
    assert.equal(outcome.status, "failed");
    assert.deepEqual(marked, []);
  });

  it("includes pickup wording and omits delivery fee for pickup orders", async () => {
    const { sendEmail, calls } = mockSend({ ok: true, id: "re_ord_2" });
    await sendOrderConfirmationOnAccept({
      order: {
        ...orderBase,
        fulfillment_type: "pickup",
        delivery_fee_cents: 0,
        estimated_minutes: 20,
      },
      sendEmail,
    });
    assert.match(calls[0]?.text ?? "", /Abholung/);
    assert.doesNotMatch(calls[0]?.text ?? "", /Liefergebühr/);
    assert.match(calls[0]?.text ?? "", /20 Minuten/);
  });
});

describe("accept email failure isolation", () => {
  it("send helpers return failed when sendEmail throws", async () => {
    const sendEmail = async (): Promise<SendEmailOutcome> => {
      throw new Error("network down");
    };
    const outcome = await sendOrderConfirmationOnAccept({
      order: orderBase,
      sendEmail,
    });
    assert.deepEqual(outcome, {
      status: "failed",
      error: "network down",
    });
  });
});
