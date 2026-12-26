import { NextResponse } from "next/server";
import {
  parseJsonObjectBody,
  readBoundedString,
} from "@/lib/api/parse-json-object";
import { requireAdminSession } from "@/lib/auth/admin-api";
import { firstRow, requireSql, rowsAsArray } from "@/lib/db";
import type { AdminReservationRow } from "@/lib/reservations/admin-reservations";
import { insertAdminReservation } from "@/lib/reservations/create-reservation";
import { RESERVATION_STATUSES } from "@/lib/reservations/types";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

export async function GET(request: Request) {
  const authResult = await requireAdminSession();
  if ("error" in authResult) return authResult.error;

  const url = new URL(request.url);
  const statusFilter = url.searchParams.get("status");
  if (
    statusFilter &&
    !RESERVATION_STATUSES.includes(
      statusFilter as (typeof RESERVATION_STATUSES)[number],
    )
  ) {
    return NextResponse.json({ error: "Invalid status filter." }, { status: 400 });
  }

  const sql = requireSql();
  const restaurant = firstRow<{ id: string; name: string }>(
    await sql`select id, name from restaurant limit 1`,
  );
  if (!restaurant) {
    return NextResponse.json({
      reservations: [],
      pendingCount: 0,
      restaurantName: "Pizzeria Adria",
    });
  }

  const rows = rowsAsArray<AdminReservationRow>(
    statusFilter
      ? await sql`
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
          where restaurant_id = ${restaurant.id}
            and status = ${statusFilter}
          order by reservation_date asc, reservation_time asc, created_at desc
        `
      : await sql`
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
          where restaurant_id = ${restaurant.id}
          order by reservation_date asc, reservation_time asc, created_at desc
        `,
  );

  const pendingCount = rows.filter((r) => r.status === "pending").length;

  return NextResponse.json({
    reservations: rows,
    pendingCount,
    restaurantName: restaurant.name,
  });
}

export async function POST(request: Request) {
  const authResult = await requireAdminSession();
  if ("error" in authResult) return authResult.error;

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
  const body = parsedBody.value;

  const reservationDate =
    typeof body.reservationDate === "string" ? body.reservationDate.trim() : "";
  if (!isValidCalendarDate(reservationDate)) {
    return NextResponse.json(
      { error: "Please enter a valid date." },
      { status: 400 },
    );
  }

  const reservationTime =
    typeof body.reservationTime === "string"
      ? body.reservationTime.trim().slice(0, 5)
      : "";
  if (!TIME_RE.test(reservationTime)) {
    return NextResponse.json(
      { error: "Please enter a valid time (HH:MM)." },
      { status: 400 },
    );
  }

  const partySize = Number(body.partySize);
  if (!Number.isInteger(partySize) || partySize < 1 || partySize > 20) {
    return NextResponse.json(
      { error: "Party size must be between 1 and 20 guests." },
      { status: 400 },
    );
  }

  const customerName = readBoundedString(body.customerName, 120);
  if (!customerName || customerName.length < 2) {
    return NextResponse.json(
      { error: "Please enter the guest name." },
      { status: 400 },
    );
  }

  const customerPhone = readBoundedString(body.customerPhone, 40);
  if (!customerPhone || customerPhone.length < 3) {
    return NextResponse.json(
      { error: "Please enter a phone number." },
      { status: 400 },
    );
  }

  let customerEmail: string | null = null;
  if (
    body.customerEmail !== undefined &&
    body.customerEmail !== null &&
    String(body.customerEmail).trim() !== ""
  ) {
    const email = readBoundedString(body.customerEmail, 160);
    if (!email || !EMAIL_RE.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 },
      );
    }
    customerEmail = email;
  }

  let notes: string | null = null;
  if (
    body.notes !== undefined &&
    body.notes !== null &&
    String(body.notes).trim() !== ""
  ) {
    const parsed = readBoundedString(body.notes, 1000);
    if (!parsed) {
      return NextResponse.json(
        { error: "Guest note must be 1000 characters or fewer." },
        { status: 400 },
      );
    }
    notes = parsed;
  }

  let adminNote: string | null = null;
  if (
    body.adminNote !== undefined &&
    body.adminNote !== null &&
    String(body.adminNote).trim() !== ""
  ) {
    const parsed = readBoundedString(body.adminNote, 1000);
    if (!parsed) {
      return NextResponse.json(
        { error: "Staff note must be 1000 characters or fewer." },
        { status: 400 },
      );
    }
    adminNote = parsed;
  }

  const rawStatus = body.status === undefined ? "confirmed" : body.status;
  if (rawStatus !== "confirmed" && rawStatus !== "pending") {
    return NextResponse.json(
      { error: "Initial status must be confirmed or pending." },
      { status: 400 },
    );
  }

  const sql = requireSql();
  const restaurant = firstRow<{ id: string }>(
    await sql`select id from restaurant limit 1`,
  );
  if (!restaurant) {
    return NextResponse.json(
      { error: "Restaurant not found." },
      { status: 404 },
    );
  }

  const reservation = await insertAdminReservation(sql, {
    restaurantId: restaurant.id,
    reservationDate,
    reservationTime,
    partySize,
    customerName,
    customerPhone,
    customerEmail,
    notes,
    adminNote,
    status: rawStatus,
    now: new Date(),
  });

  return NextResponse.json({ ok: true, reservation }, { status: 201 });
}
