import { randomBytes, randomUUID } from "node:crypto";
import type { Sql } from "@/lib/db";
import { firstRow } from "@/lib/db";
import { isPostgresUniqueViolation } from "@/lib/ordering/postgres-errors";
import { restaurantTimeZone } from "@/lib/open-status";
import { formatReservationNumber } from "@/lib/reservations/reservation-number";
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
      order by length(reservation_number) desc, reservation_number desc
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