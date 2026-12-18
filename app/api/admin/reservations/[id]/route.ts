import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth/admin-api";
import { firstRow, requireSql } from "@/lib/db";
import { RESERVATION_STATUSES, type ReservationStatus } from "@/lib/reservations/types";
import {
  parseJsonObjectBody,
  readBoundedString,
} from "@/lib/api/parse-json-object";
import { isUuid } from "@/lib/validate-uuid";

type Params = { params: Promise<{ id: string }> };

type PatchBody = {
  status?: ReservationStatus;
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

  if (body.status && !RESERVATION_STATUSES.includes(body.status)) {
    return NextResponse.json({ error: "Invalid status." }, { status: 400 });
  }

  if (!body.status && body.adminNote === undefined) {
    return NextResponse.json({ error: "Nothing to update." }, { status: 400 });
  }

  const sql = requireSql();
  const restaurant = firstRow<{ id: string }>(
    await sql`select id from restaurant limit 1`,
  );
  if (!restaurant) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const existing = firstRow<{ id: string; status: string }>(
    await sql`
      select id, status from table_reservation
      where id = ${id} and restaurant_id = ${restaurant.id}
      limit 1
    `,
  );
  if (!existing) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const nextStatus = body.status ?? (existing.status as ReservationStatus);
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

  const updated = firstRow<{ id: string; status: string }>(
    adminNote !== undefined
      ? await sql`
          update table_reservation
          set status = ${nextStatus},
            admin_note = ${adminNote}
          where id = ${id} and restaurant_id = ${restaurant.id}
          returning id, status
        `
      : await sql`
          update table_reservation
          set status = ${nextStatus}
          where id = ${id} and restaurant_id = ${restaurant.id}
          returning id, status
        `,
  );

  if (!updated) {
    return NextResponse.json({ error: "Update failed." }, { status: 409 });
  }

  return NextResponse.json({ ok: true, status: updated.status });
}