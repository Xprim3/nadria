import { firstRow, type Sql } from "@/lib/db";
import { isPostgresUndefinedColumn } from "@/lib/public/google-reviews";
import type { OrderStatus } from "@/lib/ordering/types";
import { resolvePaymentStatusAfterOrderAdvance } from "@/lib/ordering/order-status-payment";

export async function advanceOrderStatusWithPayment(
  sql: Sql,
  input: {
    orderId: string;
    currentStatus: OrderStatus;
    nextStatus: OrderStatus;
    paymentStatus: string | null;
  },
): Promise<{ id: string } | null> {
  const nextPayment = resolvePaymentStatusAfterOrderAdvance(
    input.nextStatus,
    input.paymentStatus,
  );
  const markPaid = nextPayment === "paid";

  try {
    return (
      firstRow<{ id: string }>(
        await sql`
          update customer_order
          set
            status = ${input.nextStatus},
            payment_status = case
              when ${markPaid} then 'paid'::text
              else payment_status
            end,
            paid_at = case
              when ${markPaid} then coalesce(paid_at, now())
              else paid_at
            end,
            updated_at = now()
          where id = ${input.orderId} and status = ${input.currentStatus}
          returning id
        `,
      ) ?? null
    );
  } catch (err) {
    if (!isPostgresUndefinedColumn(err)) throw err;
  }

  return (
    firstRow<{ id: string }>(
      await sql`
        update customer_order
        set
          status = ${input.nextStatus},
          payment_status = case
            when ${markPaid} then 'paid'::text
            else payment_status
          end,
          updated_at = now()
        where id = ${input.orderId} and status = ${input.currentStatus}
        returning id
      `,
    ) ?? null
  );
}