import { firstRow, type Sql } from "@/lib/db";

export async function markReservationConfirmationEmailSent(
  sql: Sql,
  reservationId: string,
): Promise<boolean> {
  const row = firstRow<{ id: string }>(
    await sql`
      update table_reservation
      set confirmation_email_sent_at = now()
      where id = ${reservationId}
        and confirmation_email_sent_at is null
      returning id
    `,
  );
  return Boolean(row);
}

export async function markOrderConfirmationEmailSent(
  sql: Sql,
  orderId: string,
): Promise<boolean> {
  const row = firstRow<{ id: string }>(
    await sql`
      update customer_order
      set confirmation_email_sent_at = now()
      where id = ${orderId}
        and confirmation_email_sent_at is null
      returning id
    `,
  );
  return Boolean(row);
}
