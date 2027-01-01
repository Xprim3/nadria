import {restaurantProfile,type ProfileFields} from "@/lib/restaurant-profile";
import { transitions } from "@/lib/reservations/board";
import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth/admin-api";
import { firstRow, requireSql } from "@/lib/db";
import { RESERVATION_STATUSES, type ReservationStatus } from "@/lib/reservations/types";
import {
  parseJsonObjectBody,
  readBoundedString,
} from "@/lib/api/parse-json-object";
import { isUuid } from "@/lib/validate-uuid";
import { markReservationConfirmationEmailSent } from "@/lib/email/mark-confirmation-sent";
import {
  logAcceptEmailOutcome,
  sendReservationConfirmationOnAccept,
} from "@/lib/email/send-on-accept";

type Params = { params: Promise<{ id: string }> };

type PatchBody = {
  status?: ReservationStatus;
  expectedVersion?: string;
  adminNote?: string | null;
};

export async function PATCH(request: Request, { params }: Params) {
  const authResult = await requireAdminSession();
  if ("error" in authResult) return authResult.error;

  const { id } = await params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "Invalid reservation id." }, { status: 400 });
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

  if (body.status !== undefined && !RESERVATION_STATUSES.includes(body.status)) {
    return NextResponse.json({ error: "Invalid status." }, { status: 400 });
  }

  if (!body.status && body.adminNote === undefined) {
    return NextResponse.json({ error: "Nothing to update." }, { status: 400 });
  }

  const sql = requireSql();
  const restaurant = firstRow<ProfileFields & { id: string }>(
    await sql`select id,name,phone,email,address_line,postal_code,city from restaurant limit 1`,
  );
  if (!restaurant) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const existing = firstRow<{
    id: string;
    status: ReservationStatus;
    version: string;
    customer_name: string;
    customer_email: string | null;
    reservation_number: string;
    reservation_date: string;
    reservation_time: string;
    party_size: number;
    confirmation_email_sent_at: string | null;
  }>(
    await sql`
      select
        id,
        status,
        updated_at::text as version,
        customer_name,
        customer_email,
        reservation_number,
        reservation_date::text as reservation_date,
        reservation_time::text as reservation_time,
        party_size,
        confirmation_email_sent_at
      from table_reservation
      where id = ${id} and restaurant_id = ${restaurant.id}
      limit 1
    `,
  );
  if (!existing) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const previousStatus = existing.status as ReservationStatus;
  if (body.status && !transitions[previousStatus].includes(body.status)) {
    return NextResponse.json({error:"Reservation status changed. Refresh and review it."}, {status:409});
  }
  const nextStatus = body.status ?? previousStatus;
  let adminNote: string | null | undefined = undefined;
  if (body.adminNote !== undefined) {
    if (
      body.adminNote === null ||
      (typeof body.adminNote === "string" && !body.adminNote.trim())
    ) {
      adminNote = null;
    } else {
      const note = readBoundedString(body.adminNote, 1000);
      if (!note) {
        return NextResponse.json({ error: "Invalid admin note." }, { status: 400 });
      }
      adminNote = note;
    }
  }

  // Check the snapshot seen by the user, and guard against another write
  // between the SELECT and UPDATE even for older clients.
  if (body.expectedVersion !== undefined && body.expectedVersion !== existing.version) {
    return NextResponse.json({error:"Reservation changed. Refresh and review it."},{status:409});
  }
  const updated = firstRow<{ id: string; status: string }>(
    await sql`
      with changed as (
        update table_reservation
        set status = ${nextStatus},
            admin_note = case when ${adminNote !== undefined}::boolean
              then ${adminNote ?? null}::text else admin_note end,
            updated_at = clock_timestamp()
        where id = ${id} and restaurant_id = ${restaurant.id}
          and status = ${previousStatus}
          and updated_at = ${existing.version}::timestamptz
        returning id, status
      ), logged as (
        insert into reservation_status_history
          (reservation_id, previous_status, next_status, changed_by)
        select id, ${previousStatus}::text, status, ${authResult.session.user.email}
        from changed where status <> ${previousStatus}
      )
      select id, status from changed
    `,
  );

  if (!updated) {
    return NextResponse.json({ error: "Update failed." }, { status: 409 });
  }

  if (nextStatus === "confirmed" && previousStatus !== "confirmed") {
    try {
      const outcome = await sendReservationConfirmationOnAccept({
        restaurant:restaurantProfile(restaurant),
        previousStatus,
        nextStatus,
        reservation: existing,
        markSent: (reservationId) =>
          markReservationConfirmationEmailSent(sql, reservationId),
      });
      logAcceptEmailOutcome("reservation", id, outcome);
    } catch (error) {
      console.error("[email] confirmation unexpected error", {
        kind: "reservation",
        entityId: id,
        error: error instanceof Error ? error.message : "unknown",
      });
    }
  }

  return NextResponse.json({ ok: true, status: updated.status });
}
