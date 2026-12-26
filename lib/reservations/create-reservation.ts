import { randomBytes, randomUUID } from "node:crypto";
import type { Sql } from "@/lib/db";
import { firstRow } from "@/lib/db";
import { isPostgresUniqueViolation } from "@/lib/ordering/postgres-errors";
import { restaurantTimeZone } from "@/lib/open-status";
import { formatReservationNumber } from "@/lib/reservations/reservation-number";
import type { AdminReservationRow } from "@/lib/reservations/admin-reservations";
import type { PublicReservationSummary, ReservationStatus } from "@/lib/reservations/types";

async function nextReservationSequence(
  sql: Sql,
  restaurantId: string,
  prefix: string,
) {
  const recent = firstRow<{ reservation_number: string }>(
    await sql`
      select reservation_number
      from table_reservation
      where restaurant_id = ${restaurantId}
        and reservation_number like ${`${prefix}%`}
      order by created_at desc
      limit 1
    `,
  );
  let seq = 1;
  if (recent?.reservation_number) {
    const part = recent.reservation_number.split("-").pop();
    const parsed = Number(part);
    if (Number.isFinite(parsed)) seq = parsed + 1;
  }
  return seq;
}

export async function insertReservation(
  sql: Sql,
  params: {
    restaurantId: string;
    reservationDate: string;
    reservationTime: string;
    partySize: number;
    customerName: string;
    customerPhone: string;
    customerEmail: string | null;
    notes: string | null;
    now: Date;
  },
): Promise<PublicReservationSummary> {
  const id = randomUUID();
  const publicToken = randomBytes(24).toString("hex");
  const ymd = new Intl.DateTimeFormat("en-CA", {
    timeZone: restaurantTimeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
    .format(params.now)
    .replace(/-/g, "");
  const prefix = `RES-${ymd}-`;

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const seq = await nextReservationSequence(sql, params.restaurantId, prefix);
    const reservationNumber = formatReservationNumber(seq, params.now);
    try {
      await sql`
        insert into table_reservation (
          id, restaurant_id, reservation_number, public_token, status,
          reservation_date, reservation_time, party_size,
          customer_name, customer_phone, customer_email, notes
        ) values (
          ${id}, ${params.restaurantId}, ${reservationNumber}, ${publicToken},
          'pending', ${params.reservationDate}, ${params.reservationTime},
          ${params.partySize}, ${params.customerName}, ${params.customerPhone},
          ${params.customerEmail}, ${params.notes}
        )
      `;
      return {
        reservationNumber,
        publicToken,
        status: "pending" satisfies ReservationStatus,
        reservationDate: params.reservationDate,
        reservationTime: params.reservationTime,
        partySize: params.partySize,
        customerName: params.customerName,
      };
    } catch (err) {
      if (isPostgresUniqueViolation(err) && attempt < 4) continue;
      throw err;
    }
  }
  throw new Error("reservation_insert_failed");
}

export async function insertAdminReservation(
  sql: Sql,
  params: {
    restaurantId: string;
    reservationDate: string;
    reservationTime: string;
    partySize: number;
    customerName: string;
    customerPhone: string;
    customerEmail: string | null;
    notes: string | null;
    adminNote: string | null;
    status: Extract<ReservationStatus, "confirmed" | "pending">;
    now: Date;
  },
): Promise<AdminReservationRow> {
  const id = randomUUID();
  const publicToken = randomBytes(24).toString("hex");
  const ymd = new Intl.DateTimeFormat("en-CA", {
    timeZone: restaurantTimeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
    .format(params.now)
    .replace(/-/g, "");
  const prefix = `RES-${ymd}-`;

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const seq = await nextReservationSequence(sql, params.restaurantId, prefix);
    const reservationNumber = formatReservationNumber(seq, params.now);
    try {
      const inserted = firstRow<AdminReservationRow>(
        await sql`
          insert into table_reservation (
            id, restaurant_id, reservation_number, public_token, status,
            reservation_date, reservation_time, party_size,
            customer_name, customer_phone, customer_email, notes, admin_note
          ) values (
            ${id}, ${params.restaurantId}, ${reservationNumber}, ${publicToken},
            ${params.status}, ${params.reservationDate}, ${params.reservationTime},
            ${params.partySize}, ${params.customerName}, ${params.customerPhone},
            ${params.customerEmail}, ${params.notes}, ${params.adminNote}
          )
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
      if (!inserted) throw new Error("reservation_insert_failed");
      return inserted;
    } catch (err) {
      if (isPostgresUniqueViolation(err) && attempt < 4) continue;
      throw err;
    }
  }
  throw new Error("reservation_insert_failed");
}