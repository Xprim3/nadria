import { randomBytes, randomUUID } from "node:crypto";
import type { Sql } from "@/lib/db";
import { firstRow } from "@/lib/db";
import { formatDailyOrderNumber } from "@/lib/ordering/order-number";
import { isPostgresUniqueViolation } from "@/lib/ordering/postgres-errors";
import type { PricedCartLine } from "@/lib/ordering/types";

export type InsertOrderParams = {
  restaurantId: string;
  orderNumber: string;
  publicToken: string;
  fulfillmentType: string;
  requestedTimeType: string;
  requestedFor: Date | null;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  deliveryStreet: string | null;
  deliveryHouseNumber: string | null;
  deliveryPostalCode: string | null;
  deliveryCity: string | null;
  deliveryFloorNotes: string | null;
  deliveryZoneId: string | null;
  paymentDb: string;
  subtotalCents: number;
  deliveryFeeCents: number;
  totalCents: number;
  customerNotes: string | null;
  lines: PricedCartLine[];
};

async function nextSequence(
  sql: Sql,
  restaurantId: string,
  prefix: string,
) {
  const recent = firstRow<{ order_number: string }>(
    await sql`
      select order_number
      from customer_order
      where restaurant_id = ${restaurantId}
        and order_number like ${`${prefix}%`}
      order by created_at desc
      limit 1
    `,
  );
  let seq = 1;
  if (recent?.order_number) {
    const part = recent.order_number.split("-").pop();
    const parsed = Number(part);
    if (Number.isFinite(parsed)) seq = parsed + 1;
  }
  return seq;
}

export async function insertOrderAtomically(
  sql: Sql,
  params: Omit<InsertOrderParams, "orderNumber" | "publicToken">,
  at: Date,
): Promise<{ orderNumber: string; publicToken: string }> {
  const publicToken = randomBytes(24).toString("hex");
  const prefix = formatDailyOrderNumber(0, at).slice(0, -3);
  let seq = await nextSequence(sql, params.restaurantId, prefix);

  const maxAttempts = 5;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const orderNumber = formatDailyOrderNumber(seq, at);
    const orderId = randomUUID();

    try {
      await sql.transaction((txn) => {
        const queries = [
          txn`
            insert into customer_order (
              id, restaurant_id, order_number, public_token, status,
              fulfillment_type, requested_time_type, requested_for,
              customer_name, customer_phone, customer_email,
              delivery_street, delivery_house_number, delivery_postal_code,
              delivery_city, delivery_floor_notes, delivery_zone_id,
              payment_method, subtotal_cents, delivery_fee_cents, total_cents,
              customer_notes
            ) values (
              ${orderId}, ${params.restaurantId}, ${orderNumber}, ${publicToken}, 'pending',
              ${params.fulfillmentType}, ${params.requestedTimeType}, ${params.requestedFor},
              ${params.customerName}, ${params.customerPhone}, ${params.customerEmail},
              ${params.deliveryStreet}, ${params.deliveryHouseNumber}, ${params.deliveryPostalCode},
              ${params.deliveryCity}, ${params.deliveryFloorNotes}, ${params.deliveryZoneId},
              ${params.paymentDb}, ${params.subtotalCents}, ${params.deliveryFeeCents},
              ${params.totalCents}, ${params.customerNotes}
            )
          `,
        ];

        for (const line of params.lines) {
          const orderItemId = randomUUID();
          queries.push(
            txn`
              insert into order_item (
                id, order_id, menu_item_id, item_number_snapshot, name_snapshot,
                unit_price_cents, vat_rate_snapshot, quantity, item_notes
              ) values (
                ${orderItemId}, ${orderId}, ${line.menuItemId}, ${line.itemNumber},
                ${line.name}, ${line.unitTotalCents}, ${line.vatRate},
                ${line.quantity}, ${line.note}
              )
            `,
          );
          for (const mod of line.modifiers) {
            queries.push(
              txn`
                insert into order_item_modifier (
                  order_item_id, group_name_snapshot, option_name_snapshot,
                  price_cents_snapshot
                ) values (
                  ${orderItemId}, ${mod.groupName}, ${mod.optionName},
                  ${mod.priceCents}
                )
              `,
            );
          }
        }
        return queries;
      });

      return { orderNumber, publicToken };
    } catch (err) {
      if (isPostgresUniqueViolation(err) && attempt < maxAttempts - 1) {
        seq += 1;
        continue;
      }
      throw err;
    }
  }

  throw new Error("Order number allocation failed after retries.");
}