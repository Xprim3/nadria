import type {
  CartLineInput,
  FulfillmentType,
  PriceBreakdown,
  PricedCartLine,
} from "@/lib/ordering/types";
import type {
  CatalogDeliveryZone,
  CatalogMenuItem,
} from "@/lib/ordering/catalog";
import { customerPostalMatchesZone } from "@/lib/ordering/delivery-zone-postal";
import { validateModifierBounds } from "@/lib/ordering/validation";

export class OrderValidationError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "OrderValidationError";
    this.code = code;
  }
}

function modifiersTotalCents(
  item: CatalogMenuItem,
  selectedOptionIds: string[],
) {
  const optionById = new Map<string, { group: CatalogMenuItem["modifierGroups"][0]; option: (typeof item.modifierGroups)[0]["options"][0] }>();
  for (const group of item.modifierGroups) {
    for (const opt of group.options) {
      optionById.set(opt.id, { group, option: opt });
    }
  }

  const seenOption = new Set<string>();
  for (const optionId of selectedOptionIds) {
    if (seenOption.has(optionId)) {
      throw new OrderValidationError(
        "modifier_duplicate",
        "Doppelte Extras sind nicht erlaubt.",
      );
    }
    seenOption.add(optionId);
  }

  const byGroup = new Map<string, string[]>();
  for (const optionId of selectedOptionIds) {
    const hit = optionById.get(optionId);
    if (!hit) {
      throw new OrderValidationError("modifier_invalid", "Ungültige Auswahl.");
    }
    if (!hit.option.is_available) {
      throw new OrderValidationError(
        "modifier_unavailable",
        `${hit.option.name} ist nicht verfügbar.`,
      );
    }
    const list = byGroup.get(hit.group.id) ?? [];
    list.push(optionId);
    byGroup.set(hit.group.id, list);
  }

  for (const group of item.modifierGroups) {
    const bounds = validateModifierBounds({
      isRequired: group.is_required,
      minSelect: group.min_select,
      maxSelect: group.max_select,
    });
    const picked = byGroup.get(group.id) ?? [];
    if (picked.length < bounds.minSelect) {
      throw new OrderValidationError(
        "modifier_min",
        `Bitte wähle mindestens ${bounds.minSelect} Option(en) für „${group.name}".`,
      );
    }
    if (picked.length > bounds.maxSelect) {
      throw new OrderValidationError(
        "modifier_max",
        `Maximal ${bounds.maxSelect} Option(en) für „${group.name}".`,
      );
    }
  }

  const priced = selectedOptionIds.map((optionId) => {
    const hit = optionById.get(optionId)!;
    return {
      groupId: hit.group.id,
      groupName: hit.group.name,
      optionId: hit.option.id,
      optionName: hit.option.name,
      priceCents: hit.option.price_cents,
    };
  });

  const modifierTotal = priced.reduce((sum, m) => sum + m.priceCents, 0);
  return { priced, modifierTotal };
}

export function priceCartLines(
  lines: CartLineInput[],
  catalog: Map<string, CatalogMenuItem>,
  fulfillment: FulfillmentType,
): PricedCartLine[] {
  if (lines.length === 0) {
    throw new OrderValidationError("cart_empty", "Der Warenkorb ist leer.");
  }

  const priced: PricedCartLine[] = [];
  for (const line of lines) {
    if (
      !Number.isInteger(line.quantity) ||
      line.quantity < 1 ||
      line.quantity > 99
    ) {
      throw new OrderValidationError("quantity_invalid", "Ungültige Menge.");
    }
    const item = catalog.get(line.menuItemId);
    if (!item || !item.is_available) {
      throw new OrderValidationError("item_unavailable", "Ein Gericht ist nicht verfügbar.");
    }
    if (fulfillment === "pickup" && !item.is_pickup_available) {
      throw new OrderValidationError(
        "item_fulfillment",
        `${item.name} ist nicht zur Abholung verfügbar.`,
      );
    }
    if (fulfillment === "delivery" && !item.is_delivery_available) {
      throw new OrderValidationError(
        "item_fulfillment",
        `${item.name} ist nicht zur Lieferung verfügbar.`,
      );
    }

    const optionIds = line.modifiers.map((m) => m.optionId);
    const { priced: modifierLines, modifierTotal } = modifiersTotalCents(
      item,
      optionIds,
    );
    const unitTotalCents = item.price_cents + modifierTotal;
    priced.push({
      menuItemId: item.id,
      itemNumber: item.item_number,
      name: item.name,
      vatRate: item.vat_rate,
      quantity: line.quantity,
      note: line.note?.trim() || null,
      unitBaseCents: item.price_cents,
      modifiers: modifierLines,
      unitTotalCents,
      lineTotalCents: unitTotalCents * line.quantity,
    });
  }
  return priced;
}

export function computePriceBreakdown(input: {
  lines: CartLineInput[];
  catalog: Map<string, CatalogMenuItem>;
  fulfillment: FulfillmentType;
  globalMinOrderCents: number;
  deliveryZone: CatalogDeliveryZone | null;
}): PriceBreakdown {
  const pricedLines = priceCartLines(
    input.lines,
    input.catalog,
    input.fulfillment,
  );
  const subtotalCents = pricedLines.reduce(
    (sum, line) => sum + line.lineTotalCents,
    0,
  );

  let deliveryFeeCents = 0;
  let zoneMin = 0;
  if (input.fulfillment === "delivery") {
    if (!input.deliveryZone || !input.deliveryZone.is_active) {
      throw new OrderValidationError(
        "delivery_zone",
        "Bitte wähle ein gültiges Liefergebiet.",
      );
    }
    deliveryFeeCents = input.deliveryZone.fee_cents;
    zoneMin = input.deliveryZone.min_order_cents;
  }

  const effectiveMinOrderCents = Math.max(
    input.globalMinOrderCents,
    zoneMin,
  );
  const minOrderMet = subtotalCents >= effectiveMinOrderCents;

  return {
    lines: pricedLines,
    subtotalCents,
    deliveryFeeCents,
    totalCents: subtotalCents + deliveryFeeCents,
    effectiveMinOrderCents,
    minOrderMet,
  };
}

export type CheckoutDeliveryFeeState =
  | { kind: "pickup" }
  | { kind: "pending" }
  | { kind: "unavailable" }
  | { kind: "fee"; cents: number };

export type CheckoutBreakdown = PriceBreakdown & {
  deliveryFeeState: CheckoutDeliveryFeeState;
  /** Total shown in UI (subtotal when delivery fee is still pending). */
  displayTotalCents: number;
  /** Small hint beside Gesamt, e.g. zzgl. Liefergebühr */
  displayTotalHint: string | null;
  /** True when the cart can be submitted (strict totals + min order). */
  checkoutReady: boolean;
};

export function computeCheckoutBreakdown(input: {
  lines: CartLineInput[];
  catalog: Map<string, CatalogMenuItem>;
  fulfillment: FulfillmentType;
  globalMinOrderCents: number;
  deliveryZone: CatalogDeliveryZone | null;
  customerPostalCode: string;
}): CheckoutBreakdown | null {
  if (input.lines.length === 0) return null;

  if (input.fulfillment === "pickup") {
    try {
      const core = computePriceBreakdown({
        lines: input.lines,
        catalog: input.catalog,
        fulfillment: "pickup",
        globalMinOrderCents: input.globalMinOrderCents,
        deliveryZone: null,
      });
      return {
        ...core,
        deliveryFeeState: { kind: "pickup" },
        displayTotalCents: core.totalCents,
        displayTotalHint: null,
        checkoutReady: core.minOrderMet,
      };
    } catch {
      return null;
    }
  }

  const zone = input.deliveryZone;
  const plz = input.customerPostalCode.trim();

  if (!zone || !zone.is_active) {
    try {
      const pricedLines = priceCartLines(
        input.lines,
        input.catalog,
        "delivery",
      );
      const subtotalCents = pricedLines.reduce(
        (sum, line) => sum + line.lineTotalCents,
        0,
      );
      const effectiveMinOrderCents = input.globalMinOrderCents;
      const minOrderMet = subtotalCents >= effectiveMinOrderCents;
      return {
        lines: pricedLines,
        subtotalCents,
        deliveryFeeCents: 0,
        totalCents: subtotalCents,
        effectiveMinOrderCents,
        minOrderMet,
        deliveryFeeState: { kind: "pending" },
        displayTotalCents: subtotalCents,
        displayTotalHint: "(zzgl. Liefergebühr)",
        checkoutReady: false,
      };
    } catch {
      return null;
    }
  }

  if (plz && !customerPostalMatchesZone(plz, zone)) {
    try {
      const pricedLines = priceCartLines(
        input.lines,
        input.catalog,
        "delivery",
      );
      const subtotalCents = pricedLines.reduce(
        (sum, line) => sum + line.lineTotalCents,
        0,
      );
      const effectiveMinOrderCents = Math.max(
        input.globalMinOrderCents,
        zone.min_order_cents,
      );
      const minOrderMet = subtotalCents >= effectiveMinOrderCents;
      return {
        lines: pricedLines,
        subtotalCents,
        deliveryFeeCents: 0,
        totalCents: subtotalCents,
        effectiveMinOrderCents,
        minOrderMet,
        deliveryFeeState: { kind: "unavailable" },
        displayTotalCents: subtotalCents,
        displayTotalHint: null,
        checkoutReady: false,
      };
    } catch {
      return null;
    }
  }

  if (!plz) {
    try {
      const pricedLines = priceCartLines(
        input.lines,
        input.catalog,
        "delivery",
      );
      const subtotalCents = pricedLines.reduce(
        (sum, line) => sum + line.lineTotalCents,
        0,
      );
      const effectiveMinOrderCents = Math.max(
        input.globalMinOrderCents,
        zone.min_order_cents,
      );
      const minOrderMet = subtotalCents >= effectiveMinOrderCents;
      return {
        lines: pricedLines,
        subtotalCents,
        deliveryFeeCents: zone.fee_cents,
        totalCents: subtotalCents + zone.fee_cents,
        effectiveMinOrderCents,
        minOrderMet,
        deliveryFeeState: { kind: "pending" },
        displayTotalCents: subtotalCents,
        displayTotalHint: "(zzgl. Liefergebühr)",
        checkoutReady: false,
      };
    } catch {
      return null;
    }
  }

  try {
    const core = computePriceBreakdown({
      lines: input.lines,
      catalog: input.catalog,
      fulfillment: "delivery",
      globalMinOrderCents: input.globalMinOrderCents,
      deliveryZone: zone,
    });
    return {
      ...core,
      deliveryFeeState: { kind: "fee", cents: core.deliveryFeeCents },
      displayTotalCents: core.totalCents,
      displayTotalHint: null,
      checkoutReady: core.minOrderMet,
    };
  } catch {
    return null;
  }
}

export function vatBreakdownFromLines(lines: PricedCartLine[]) {
  const buckets: Record<7 | 19, number> = { 7: 0, 19: 0 };
  for (const line of lines) {
    const gross = line.lineTotalCents;
    const net = Math.round((gross * 100) / (100 + line.vatRate));
    const vat = gross - net;
    buckets[line.vatRate] += vat;
  }
  return buckets;
}