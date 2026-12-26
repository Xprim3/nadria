import { hasAdminSession } from "@/lib/auth/admin-session";
import { loadOrderingCatalogForRestaurant } from "@/lib/data/ordering-storefront";
import { firstRow, requireSql, type Sql } from "@/lib/db";
import {
  PUBLIC_ORDERING_DISABLED_MESSAGE,
  isPublicOrderingGateOpen,
} from "@/lib/ordering/public-ordering-gate";
import { OrderValidationError } from "@/lib/ordering/pricing";
import { validatePlaceOrderInput, type ValidatePlaceOrderMode } from "@/lib/ordering/validate-order";
import type { PlaceOrderInput } from "@/lib/ordering/types";

export type PreparedPlaceOrder = {
  sql: Sql;
  restaurantId: string;
  validated: ReturnType<typeof validatePlaceOrderInput>;
  body: PlaceOrderInput;
  now: Date;
};

export async function prepareValidatedPlaceOrder(input: {
  body: PlaceOrderInput;
  paymentMode: ValidatePlaceOrderMode;
}): Promise<
  | { ok: true; prepared: PreparedPlaceOrder }
  | { ok: false; status: number; error: string }
> {
  const sql = requireSql();
  const restaurant = firstRow<{ id: string }>(
    await sql`select id from restaurant limit 1`,
  );
  if (!restaurant) {
    return { ok: false, status: 503, error: "Restaurant nicht gefunden." };
  }

  const { catalog, deliveryZones, settings, hours } =
    await loadOrderingCatalogForRestaurant(restaurant.id);

  const isAdmin = await hasAdminSession();
  if (!isPublicOrderingGateOpen(settings.ordering_enabled, isAdmin)) {
    return {
      ok: false,
      status: 503,
      error: PUBLIC_ORDERING_DISABLED_MESSAGE,
    };
  }

  const settingsForValidation =
    isAdmin && !settings.ordering_enabled
      ? { ...settings, ordering_enabled: true }
      : settings;

  const now = new Date();
  try {
    const validated = validatePlaceOrderInput({
      body: input.body,
      settings: settingsForValidation,
      hours,
      catalog,
      deliveryZones,
      now,
      paymentMode: input.paymentMode,
    });

    return {
      ok: true,
      prepared: {
        sql,
        restaurantId: restaurant.id,
        validated,
        body: input.body,
        now,
      },
    };
  } catch (err) {
    if (err instanceof OrderValidationError) {
      return { ok: false, status: 400, error: err.message };
    }
    throw err;
  }
}