import { firstRow, type Sql } from "@/lib/db";
import { isPostgresUndefinedColumn } from "@/lib/public/google-reviews";
import type { OrderStatus } from "@/lib/ordering/types";
import { canFinishOrder, needsCashConfirmation } from "@/lib/ordering/order-status-payment";

export async function advanceOrderStatusWithPayment(
  sql: Sql,
  input: {
    orderId: string;
    currentStatus: OrderStatus;
    nextStatus: OrderStatus;
    cashReceived: boolean;
    paymentMethod: string;
    paymentStatus: string | null;
  },
): Promise<{ id: string } | null> {
  if (input.nextStatus === "completed" && !canFinishOrder(
    input.currentStatus, input.paymentMethod, input.paymentStatus, input.cashReceived,
  )) return null;
  const markPaid = input.nextStatus === "completed" && input.cashReceived &&
    needsCashConfirmation(input.paymentMethod, input.paymentStatus);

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
          and payment_method = ${input.paymentMethod}
          and payment_status is not distinct from ${input.paymentStatus}
          and (payment_method <> 'paypal' or payment_status in ('paid', 'partially_refunded'))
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
          and payment_method = ${input.paymentMethod}
          and payment_status is not distinct from ${input.paymentStatus}
          and (payment_method <> 'paypal' or payment_status in ('paid', 'partially_refunded'))
        returning id
      `,
    ) ?? null
  );
}