import { NextResponse } from "next/server";
import {
  parseJsonObjectBody,
  readBoundedString,
} from "@/lib/api/parse-json-object";
import { requireAdminSession } from "@/lib/auth/admin-api";
import { firstRow, requireSql } from "@/lib/db";
import type { AdminReservationRow } from "@/lib/reservations/admin-reservations";
import {
  RESERVATION_STATUSES,
  type ReservationStatus,
} from "@/lib/reservations/types";
import { isUuid } from "@/lib/validate-uuid";

type Params = { params: Promise<{ id: string }> };

type PatchBody = {
  status?: ReservationStatus;
  adminNote?: string | null;
  reservationDate?: string;
  reservationTime?: string;
  partySize?: number;
  notes?: string | null;
};

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

function isValidCalendarDate(ymd: string): boolean {
  if (!DATE_RE.test(ymd)) return false;
  const [y, m, d] = ymd.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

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

  const hasAnyUpdate =
    body.status !== undefined ||
    body.adminNote !== undefined ||
    body.reservationDate !== undefined ||
    body.reservationTime !== undefined ||
    body.partySize !== undefined ||
    body.notes !== undefined;

  if (!hasAnyUpdate) {
    return NextResponse.json({ error: "Nothing to update." }, { status: 400 });
  }

  if (body.status !== undefined && !RESERVATION_STATUSES.includes(body.status)) {
    return NextResponse.json({ error: "Invalid status." }, { status: 400 });
  }

  let nextDate: string | undefined;
  if (body.reservationDate !== undefined) {
    if (
      typeof body.reservationDate !== "string" ||
      !isValidCalendarDate(body.reservationDate.trim())
    ) {
      return NextResponse.json(
        { error: "Please enter a valid date." },
        { status: 400 },
      );
    }
    nextDate = body.reservationDate.trim();
  }

  let nextTime: string | undefined;
  if (body.reservationTime !== undefined) {
    const trimmed =
      typeof body.reservationTime === "string"
        ? body.reservationTime.trim().slice(0, 5)
        : "";
    if (!TIME_RE.test(trimmed)) {
      return NextResponse.json(
        { error: "Please enter a valid time (HH:MM)." },
        { status: 400 },
      );
    }
    nextTime = trimmed;
  }

  let nextPartySize: number | undefined;
  if (body.partySize !== undefined) {
    const parsed = Number(body.partySize);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 20) {
      return NextResponse.json(
        { error: "Party size must be between 1 and 20 guests." },
        { status: 400 },
      );
    }
    nextPartySize = parsed;
  }

  let nextAdminNote: string | null | undefined;
  if (body.adminNote !== undefined) {
    if (
      body.adminNote === null ||
      (typeof body.adminNote === "string" && !body.adminNote.trim())
    ) {
      nextAdminNote = null;
    } else {
      const note = readBoundedString(body.adminNote, 1000);
      if (!note) {
        return NextResponse.json(
          { error: "Staff note must be 1000 characters or fewer." },
          { status: 400 },
        );
      }
      nextAdminNote = note;
    }
  }

  let nextNotes: string | null | undefined;
  if (body.notes !== undefined) {
    if (
      body.notes === null ||
      (typeof body.notes === "string" && !body.notes.trim())
    ) {
      nextNotes = null;
    } else {
      const note = readBoundedString(body.notes, 1000);
      if (!note) {
        return NextResponse.json(
          { error: "Guest note must be 1000 characters or fewer." },
          { status: 400 },
        );
      }
      nextNotes = note;
    }
  }

  const sql = requireSql();
  const restaurant = firstRow<{ id: string }>(
    await sql`select id from restaurant limit 1`,
  );
  if (!restaurant) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const existing = firstRow<AdminReservationRow>(
    await sql`
      select
        id,
        reservation_number,
        status,
        to_char(reservation_date, 'YYYY-MM-DD') as reservation_date,
        to_char(reservation_time, 'HH24:MI') as reservation_time,
        party_size,
        customer_name,
        customer_phone,
        customer_email,
        notes,
        admin_note,
        created_at,
        updated_at
      from table_reservation
      where id = ${id} and restaurant_id = ${restaurant.id}
      limit 1
    `,
  );
  if (!existing) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const mergedStatus = body.status ?? existing.status;
  const mergedDate = nextDate ?? existing.reservation_date;
  const mergedTime = nextTime ?? existing.reservation_time;
  const mergedPartySize = nextPartySize ?? existing.party_size;
  const mergedAdminNote =
    nextAdminNote !== undefined ? nextAdminNote : existing.admin_note;
  const mergedNotes = nextNotes !== undefined ? nextNotes : existing.notes;

  const updated = firstRow<AdminReservationRow>(
    await sql`
      update table_reservation
      set
        status = ${mergedStatus},
        reservation_date = ${mergedDate},
        reservation_time = ${mergedTime},
        party_size = ${mergedPartySize},
        admin_note = ${mergedAdminNote},
        notes = ${mergedNotes}
      where id = ${id} and restaurant_id = ${restaurant.id}
      returning
        id,
        reservation_number,
        status,
        to_char(reservation_date, 'YYYY-MM-DD') as reservation_date,
        to_char(reservation_time, 'HH24:MI') as reservation_time,
        party_size,
        customer_name,
        customer_phone,
        customer_email,
        notes,
        admin_note,
        created_at,
        updated_at
    `,
  );

  if (!updated) {
    return NextResponse.json({ error: "Update failed." }, { status: 409 });
  }

  return NextResponse.json({
    ok: true,
    status: updated.status,
    reservation: updated,
  });
}
