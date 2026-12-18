"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { OpenStatusBadge } from "@/components/public/OpenStatusBadge";
import { isBodyScrollLockActive } from "@/components/ordering/body-scroll-lock";
import { IconDelivery, IconPickup } from "@/components/ordering/ordering-icons";
import { OrderingSlideSheet } from "@/components/ordering/OrderingSlideSheet";
import {
  CART_STORAGE_KEY,
  emptyCart,
  lineKey,
  type StoredCart,
  type StoredCartLine,
} from "@/components/ordering/cart-types";
import type { OrderingStorefrontPayload } from "@/lib/data/ordering-storefront";
import { formatPriceCentsDe } from "@/lib/format";
import {
  computeCheckoutBreakdown,
  type CheckoutBreakdown,
} from "@/lib/ordering/pricing";
import type { CatalogMenuItem } from "@/lib/ordering/catalog";
import { generateTimeSlots } from "@/lib/ordering/slots";
import type { FulfillmentType, PaymentMethod } from "@/lib/ordering/types";

const ORDERING_TOUCH = "touch-manipulation";

const ORDERING_FIELD_CLASS =
  "mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-base text-stone-900 shadow-sm outline-none transition-[border-color,box-shadow] focus:border-red-900 focus:ring-2 focus:ring-red-900/20 sm:text-sm";

function loadCart(): StoredCart {
  if (typeof window === "undefined") return emptyCart();
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return emptyCart();
    return JSON.parse(raw) as StoredCart;
  } catch {
    return emptyCart();
  }
}

function itemMap(payload: OrderingStorefrontPayload) {
  const map = new Map<string, CatalogMenuItem & { categoryName: string }>();
  for (const cat of payload.categories) {
    for (const item of cat.items) {
      map.set(item.id, { ...item, categoryName: cat.name });
    }
  }
  return map;
}

function catalogMap(payload: OrderingStorefrontPayload) {
  const map = new Map<string, CatalogMenuItem>();
  for (const cat of payload.categories) {
    for (const item of cat.items) map.set(item.id, item);
  }
  return map;
}

function resolveFulfillment(
  preferred: FulfillmentType,
  settings: OrderingStorefrontPayload["settings"],
): FulfillmentType {
  const { pickup_enabled: pickup, delivery_enabled: delivery } = settings;
  if (pickup && !delivery) return "pickup";
  if (!pickup && delivery) return "delivery";
  if (preferred === "delivery" && delivery) return "delivery";
  if (preferred === "pickup" && pickup) return "pickup";
  return pickup ? "pickup" : "delivery";
}

function fulfillmentLineWarning(
  item: CatalogMenuItem,
  fulfillment: FulfillmentType,
): string | null {
  if (fulfillment === "pickup" && !item.is_pickup_available) {
    return "Dieses Gericht ist für deine gewählte Abholung nicht verfügbar.";
  }
  if (fulfillment === "delivery" && !item.is_delivery_available) {
    return "Dieses Gericht ist für deine gewählte Lieferung nicht verfügbar.";
  }
  return null;
}

export function OrderingStorefront({ data }: { data: OrderingStorefrontPayload }) {
  const itemsById = useMemo(() => itemMap(data), [data]);
  const catalog = useMemo(() => catalogMap(data), [data]);

  const [cart, setCart] = useState<StoredCart>(() => emptyCart());
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>(
    data.categories[0]?.id ?? "",
  );
  const [customizeItem, setCustomizeItem] = useState<CatalogMenuItem | null>(null);
  const [modifierSelection, setModifierSelection] = useState<Record<string, string[]>>({});
  const [customQty, setCustomQty] = useState(1);
  const [customNote, setCustomNote] = useState("");
  const [cartOpen, setCartOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerNotes, setCustomerNotes] = useState("");
  const [street, setStreet] = useState("");
  const [houseNumber, setHouseNumber] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [city, setCity] = useState("");
  const [floorNotes, setFloorNotes] = useState("");
  const [requestedTimeType, setRequestedTimeType] = useState<"asap" | "scheduled">("asap");
  const [requestedForIso, setRequestedForIso] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash_pickup");
  const [honeypot, setHoneypot] = useState("");

  useEffect(() => {
    const stored = loadCart();
    const fulfillment = resolveFulfillment(stored.fulfillment, data.settings);
    queueMicrotask(() => setCart({ ...stored, fulfillment }));
    if (fulfillment === "pickup") {
      queueMicrotask(() => setPaymentMethod("cash_pickup"));
    } else {
      queueMicrotask(() => setPaymentMethod("cash_delivery"));
    }
  }, [data.settings]);

  useEffect(() => {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  }, [cart]);

  const setFulfillment = (fulfillment: FulfillmentType) => {
    setCart((prev) => ({ ...prev, fulfillment }));
    setPaymentMethod(
      fulfillment === "pickup" ? "cash_pickup" : "cash_delivery",
    );
  };

  const setDeliveryZoneId = (deliveryZoneId: string) => {
    setCart((prev) => ({ ...prev, deliveryZoneId }));
  };

  const filteredCategories = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.categories
      .map((cat) => ({
        ...cat,
        items: cat.items.filter((item) => {
          if (!q) return true;
          return (
            item.name.toLowerCase().includes(q) ||
            (item.item_number?.toLowerCase().includes(q) ?? false) ||
            (item.description?.toLowerCase().includes(q) ?? false)
          );
        }),
      }))
      .filter((c) => c.items.length > 0);
  }, [data.categories, search]);

  const cartHasFulfillmentConflict = useMemo(() => {
    return cart.lines.some((line) => {
      const item = itemsById.get(line.menuItemId);
      return item ? fulfillmentLineWarning(item, cart.fulfillment) !== null : false;
    });
  }, [cart.lines, cart.fulfillment, itemsById]);

  const deliveryZone =
    data.deliveryZones.find((z) => z.id === cart.deliveryZoneId) ?? null;

  const breakdown = useMemo(() => {
    return computeCheckoutBreakdown({
      lines: cart.lines.map((l) => ({
        menuItemId: l.menuItemId,
        quantity: l.quantity,
        note: l.note,
        modifiers: l.modifierOptionIds.map((optionId) => ({ optionId })),
      })),
      catalog,
      fulfillment: cart.fulfillment,
      globalMinOrderCents: data.settings.min_order_cents,
      deliveryZone: cart.fulfillment === "delivery" ? deliveryZone : null,
      customerPostalCode: postalCode,
    });
  }, [cart, catalog, data.settings.min_order_cents, deliveryZone, postalCode]);

  const timeSlots = useMemo(
    () =>
      generateTimeSlots({
        now: new Date(),
        hours: data.hours,
        slotIntervalMinutes: data.settings.slot_interval_minutes,
      }),
    [data.hours, data.settings.slot_interval_minutes],
  );

  const updateLine = useCallback((key: string, quantity: number) => {
    setCart((prev) => ({
      ...prev,
      lines:
        quantity <= 0
          ? prev.lines.filter((l) => l.key !== key)
          : prev.lines.map((l) => (l.key === key ? { ...l, quantity } : l)),
    }));
  }, []);

  const openCustomize = (item: CatalogMenuItem) => {
    setCustomizeItem(item);
    setCustomQty(1);
    setCustomNote("");
    const initial: Record<string, string[]> = {};
    for (const g of item.modifierGroups) initial[g.id] = [];
    setModifierSelection(initial);
  };

  const addSimpleItemToCart = useCallback((item: CatalogMenuItem) => {
    const key = lineKey(item.id, [], "");
    setCart((prev) => {
      const existing = prev.lines.find((l) => l.key === key);
      if (existing) {
        return {
          ...prev,
          lines: prev.lines.map((l) =>
            l.key === key ? { ...l, quantity: l.quantity + 1 } : l,
          ),
        };
      }
      const line: StoredCartLine = {
        key,
        menuItemId: item.id,
        quantity: 1,
        note: "",
        modifierOptionIds: [],
      };
      return { ...prev, lines: [...prev.lines, line] };
    });
  }, []);

  const toggleModifier = (groupId: string, optionId: string, max: number) => {
    setModifierSelection((prev) => {
      const current = prev[groupId] ?? [];
      if (current.includes(optionId)) {
        return { ...prev, [groupId]: current.filter((id) => id !== optionId) };
      }
      if (max <= 1) return { ...prev, [groupId]: [optionId] };
      if (current.length >= max) return prev;
      return { ...prev, [groupId]: [...current, optionId] };
    });
  };

  const addToCart = () => {
    if (!customizeItem) return;
    const optionIds = Object.values(modifierSelection).flat();
    const key = lineKey(customizeItem.id, optionIds, customNote);
    setCart((prev) => {
      const existing = prev.lines.find((l) => l.key === key);
      if (existing) {
        return {
          ...prev,
          lines: prev.lines.map((l) =>
            l.key === key ? { ...l, quantity: l.quantity + customQty } : l,
          ),
        };
      }
      const line: StoredCartLine = {
        key,
        menuItemId: customizeItem.id,
        quantity: customQty,
        note: customNote,
        modifierOptionIds: optionIds,
      };
      return { ...prev, lines: [...prev.lines, line] };
    });
    setCustomizeItem(null);
    setCartOpen(true);
  };

  const cartCount = cart.lines.reduce((s, l) => s + l.quantity, 0);

  const cartQtyByMenuItemId = useMemo(() => {
    const map = new Map<string, number>();
    for (const line of cart.lines) {
      map.set(line.menuItemId, (map.get(line.menuItemId) ?? 0) + line.quantity);
    }
    return map;
  }, [cart.lines]);

  const submitOrder = async () => {
    setSubmitError(null);
    if (cartHasFulfillmentConflict) {
      setSubmitError(
        "Bitte entferne Gerichte, die für deine Bestellart nicht verfügbar sind.",
      );
      return;
    }
    if (!breakdown?.checkoutReady) {
      if (cart.fulfillment === "delivery" && !cart.deliveryZoneId) {
        setSubmitError("Bitte wähle ein Liefergebiet.");
        return;
      }
      if (cart.fulfillment === "delivery" && breakdown?.deliveryFeeState.kind === "unavailable") {
        setSubmitError("Lieferung ist für diese PLZ nicht verfügbar.");
        return;
      }
      if (cart.fulfillment === "delivery" && !postalCode.trim()) {
        setSubmitError("Bitte gib deine PLZ für die Lieferung ein.");
        return;
      }
      if (!breakdown?.minOrderMet) {
        setSubmitError("Der Mindestbestellwert ist noch nicht erreicht.");
        return;
      }
      setSubmitError("Bitte vervollständige die Lieferadresse.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fulfillmentType: cart.fulfillment,
          paymentMethod,
          requestedTimeType,
          requestedForIso: requestedTimeType === "scheduled" ? requestedForIso : null,
          customerName,
          customerPhone,
          customerEmail,
          customerNotes,
          deliveryZoneId: cart.fulfillment === "delivery" ? cart.deliveryZoneId : null,
          deliveryStreet: street,
          deliveryHouseNumber: houseNumber,
          deliveryPostalCode: postalCode,
          deliveryCity: city,
          deliveryFloorNotes: floorNotes,
          honeypot,
          lines: cart.lines.map((l) => ({
            menuItemId: l.menuItemId,
            quantity: l.quantity,
            note: l.note,
            modifiers: l.modifierOptionIds.map((optionId) => ({ optionId })),
          })),
        }),
      });
      const json = (await res.json()) as { error?: string; redirectUrl?: string };
      if (!res.ok) {
        setSubmitError(json.error ?? "Bestellung fehlgeschlagen.");
        return;
      }
      localStorage.removeItem(CART_STORAGE_KEY);
      window.location.href = json.redirectUrl ?? "/";
    } catch {
      setSubmitError("Netzwerkfehler. Bitte erneut versuchen.");
    } finally {
      setSubmitting(false);
    }
  };

  const categoryTabsRef = useRef<HTMLDivElement>(null);
  const categoryButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const stickyCategoryBarRef = useRef<HTMLDivElement>(null);
  const scrollSpyLockUntilRef = useRef(0);
  const scrollSpyRafRef = useRef<number | null>(null);
  const activeCategoryRef = useRef(activeCategory);

  const [categoryScrollOffset, setCategoryScrollOffset] = useState(64);

  useEffect(() => {
    activeCategoryRef.current = activeCategory;
  }, [activeCategory]);

  const measureCategoryScrollOffset = useCallback(() => {
    const bar = stickyCategoryBarRef.current;
    if (!bar) return;
    setCategoryScrollOffset(Math.ceil(bar.offsetHeight + 12));
  }, []);

  useEffect(() => {
    measureCategoryScrollOffset();
    const bar = stickyCategoryBarRef.current;
    if (!bar) return;

    const ro = new ResizeObserver(() => measureCategoryScrollOffset());
    ro.observe(bar);
    window.addEventListener("resize", measureCategoryScrollOffset);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measureCategoryScrollOffset);
    };
  }, [measureCategoryScrollOffset]);

  const centerCategoryPill = useCallback((categoryId: string) => {
    const container = categoryTabsRef.current;
    const btn = categoryButtonRefs.current[categoryId];
    if (!container || !btn) return;
    const targetLeft = btn.offsetLeft - (container.clientWidth - btn.offsetWidth) / 2;
    container.scrollTo({
      left: Math.max(0, targetLeft),
      behavior: "smooth",
    });
  }, []);

  const updateActiveCategoryFromScroll = useCallback(() => {
    if (isBodyScrollLockActive()) return;
    if (performance.now() < scrollSpyLockUntilRef.current) return;

    const categories = filteredCategories;
    if (categories.length === 0) return;

    const bar = stickyCategoryBarRef.current;
    const activationLine = (bar?.offsetHeight ?? 0) + 24;

    const atBottom =
      window.innerHeight + window.scrollY >=
      document.documentElement.scrollHeight - 24;

    let nextId: string;
    if (atBottom) {
      nextId = categories[categories.length - 1]!.id;
    } else {
      let found = categories[0]!.id;
      for (const cat of categories) {
        const el = document.getElementById(`cat-${cat.id}`);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= activationLine) {
          found = cat.id;
        } else {
          break;
        }
      }
      nextId = found;
    }

    if (nextId !== activeCategoryRef.current) {
      activeCategoryRef.current = nextId;
      setActiveCategory(nextId);
    }
  }, [filteredCategories]);

  useEffect(() => {
    const onScroll = () => {
      if (scrollSpyRafRef.current !== null) return;
      scrollSpyRafRef.current = requestAnimationFrame(() => {
        scrollSpyRafRef.current = null;
        updateActiveCategoryFromScroll();
      });
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    updateActiveCategoryFromScroll();
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (scrollSpyRafRef.current !== null) {
        cancelAnimationFrame(scrollSpyRafRef.current);
      }
    };
  }, [updateActiveCategoryFromScroll]);

  useEffect(() => {
    centerCategoryPill(activeCategory);
  }, [activeCategory, centerCategoryPill]);

  const scrollToCategory = useCallback(
    (id: string) => {
      scrollSpyLockUntilRef.current = performance.now() + 650;
      activeCategoryRef.current = id;
      setActiveCategory(id);
      centerCategoryPill(id);

      const sectionEl = document.getElementById(`cat-${id}`);
      if (!sectionEl) return;

      const bar = stickyCategoryBarRef.current;
      const offset = Math.ceil((bar?.offsetHeight ?? 0) + 12);
      const top = Math.max(
        0,
        window.scrollY + sectionEl.getBoundingClientRect().top - offset,
      );
      window.scrollTo({ top, behavior: "smooth" });
    },
    [centerCategoryPill],
  );

  const etaMinutes =
    cart.fulfillment === "pickup"
      ? data.settings.default_pickup_minutes
      : data.settings.default_delivery_minutes;

  const cartPanel = (
    <CartPanel
      cart={cart}
      itemsById={itemsById}
      breakdown={breakdown}
      deliveryZone={deliveryZone}
      deliveryZones={data.deliveryZones}
      pickupEnabled={data.settings.pickup_enabled}
      deliveryEnabled={data.settings.delivery_enabled}
      onFulfillment={setFulfillment}
      cartHasFulfillmentConflict={cartHasFulfillmentConflict}
      onDeliveryZone={setDeliveryZoneId}
      customerName={customerName}
      setCustomerName={setCustomerName}
      customerPhone={customerPhone}
      setCustomerPhone={setCustomerPhone}
      customerEmail={customerEmail}
      setCustomerEmail={setCustomerEmail}
      customerNotes={customerNotes}
      setCustomerNotes={setCustomerNotes}
      street={street}
      setStreet={setStreet}
      houseNumber={houseNumber}
      setHouseNumber={setHouseNumber}
      postalCode={postalCode}
      setPostalCode={setPostalCode}
      city={city}
      setCity={setCity}
      floorNotes={floorNotes}
      setFloorNotes={setFloorNotes}
      requestedTimeType={requestedTimeType}
      setRequestedTimeType={setRequestedTimeType}
      requestedForIso={requestedForIso}
      setRequestedForIso={setRequestedForIso}
      timeSlots={timeSlots}
      paymentMethod={paymentMethod}
      setPaymentMethod={setPaymentMethod}
      etaMinutes={etaMinutes}
      restaurantName={data.restaurant.name}
      globalMinOrderCents={data.settings.min_order_cents}
      honeypot={honeypot}
      setHoneypot={setHoneypot}
      submitError={submitError}
      submitting={submitting}
      onSubmit={submitOrder}
      onUpdateLine={updateLine}
    />
  );

  return (
    <div className="ordering-ui min-h-svh bg-[#faf7f2] text-stone-900">
      <header className="relative z-20 border-b border-stone-200/60 bg-[#faf7f2]">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
            <div className="min-w-0">
              <Link href="/" className="text-sm font-medium text-red-900 hover:underline">
                Zur Startseite
              </Link>
              <h1 className="font-serif text-2xl font-medium text-stone-950 sm:text-3xl">
                Online bestellen
              </h1>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-2 sm:flex-row sm:items-center">
              <OpenStatusBadge status={data.openStatus} variant="plain" />
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                className={`hidden items-center gap-2 rounded-full bg-red-900 px-4 py-2 text-sm font-semibold text-amber-50 lg:inline-flex ${ORDERING_TOUCH}`}
              >
                Warenkorb
                <span className="rounded-full bg-amber-100/20 px-2 py-0.5 text-xs">
                  {cartCount}
                  {breakdown
                    ? ` · ${formatPriceCentsDe(breakdown.displayTotalCents)}`
                    : ""}
                </span>
              </button>
            </div>
          </div>

          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Menü durchsuchen..."
            className="min-w-0 w-full rounded-full border border-stone-200 bg-white px-4 py-2 text-base outline-none ring-amber-800/30 focus:ring-2 sm:text-sm"
          />
        </div>
      </header>

      <div
        ref={stickyCategoryBarRef}
        className="sticky top-0 z-50 isolate border-b border-stone-200 bg-[#faf7f2] shadow-[0_1px_0_rgba(28,25,23,0.06)] [transform:translate3d(0,0,0)]"
      >
        <div
          ref={categoryTabsRef}
          className="ordering-category-scroll mx-auto flex max-w-7xl items-center gap-2 scroll-px-4 px-4 sm:scroll-px-6 sm:px-6 lg:scroll-px-8 lg:px-8"
        >
          {filteredCategories.map((cat) => (
            <button
              key={cat.id}
              ref={(el) => {
                categoryButtonRefs.current[cat.id] = el;
              }}
              type="button"
              onClick={() => scrollToCategory(cat.id)}
              className={`${ORDERING_TOUCH} shrink-0 rounded-full px-3 py-2 text-sm font-medium leading-none transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-900/45 ${
                activeCategory === cat.id
                  ? "border border-transparent bg-amber-200 text-stone-950"
                  : "border border-stone-200 bg-white text-stone-700"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      <main className="relative z-0">
        <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:max-w-5xl lg:px-8">
          <div className="space-y-10 pb-28 lg:pb-8">
          {filteredCategories.map((cat) => (
            <section
              key={cat.id}
              id={`cat-${cat.id}`}
              className="scroll-mt-20"
              style={{ scrollMarginTop: categoryScrollOffset }}
            >
              <h2 className="font-serif text-3xl font-medium text-stone-950">{cat.name}</h2>
              {cat.description ? (
                <p className="mt-1 text-stone-600">{cat.description}</p>
              ) : null}
              <ul className="mt-4 divide-y divide-stone-200/80 border-y border-stone-200/80">
                {cat.items.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-4 py-4"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-2">
                        {item.item_number ? (
                          <span className="text-xs font-semibold uppercase tracking-wider text-amber-900">
                            {item.item_number}
                          </span>
                        ) : null}
                        <h3 className="font-serif text-xl text-stone-950">{item.name}</h3>
                      </div>
                      {item.description ? (
                        <p className="mt-1 text-sm leading-relaxed text-stone-600">
                          {item.description}
                        </p>
                      ) : null}
                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
                        <span className="font-semibold text-red-900">
                          {formatPriceCentsDe(item.price_cents)}
                        </span>
                        {item.allergens ? (
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-950">
                            Allergene: {item.allergens}
                          </span>
                        ) : null}
                        {item.additives ? (
                          <span className="rounded-full bg-stone-200 px-2 py-0.5 text-xs text-stone-800">
                            Zusatzstoffe: {item.additives}
                          </span>
                        ) : null}
                      </div>
                    </div>
                    {(() => {
                      const inCartQty = cartQtyByMenuItemId.get(item.id) ?? 0;
                      const hasModifiers = item.modifierGroups.length > 0;
                      return (
                        <button
                          type="button"
                          onClick={() =>
                            hasModifiers ? openCustomize(item) : addSimpleItemToCart(item)
                          }
                          className={`relative inline-flex h-10 min-w-10 shrink-0 items-center justify-center self-center rounded-full px-3 text-sm font-semibold transition-colors ${ORDERING_TOUCH} ${
                            inCartQty > 0 && !hasModifiers
                              ? "bg-amber-200 text-stone-950 ring-2 ring-red-900/25"
                              : "bg-red-900 text-amber-50"
                          }`}
                        >
                          {hasModifiers ? "Anpassen" : inCartQty > 0 ? inCartQty : "+"}
                          {hasModifiers && inCartQty > 0 ? (
                            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-200 px-1 text-xs font-bold text-stone-950 ring-2 ring-[#faf7f2]">
                              {inCartQty}
                            </span>
                          ) : null}
                        </button>
                      );
                    })()}
                  </li>
                ))}
              </ul>
            </section>
          ))}
          </div>
        </div>
      </main>

      <div className="safe-area-pb fixed inset-x-0 bottom-0 z-40 border-t border-stone-200 bg-[#faf7f2]/95 p-3 backdrop-blur lg:hidden">
        <button
          type="button"
          onClick={() => setCartOpen(true)}
          className={`flex w-full items-center justify-between rounded-2xl bg-red-900 px-4 py-3 text-amber-50 ${ORDERING_TOUCH}`}
        >
          <span className="font-semibold">Warenkorb ({cartCount})</span>
          <span className="font-semibold">
            {breakdown
              ? formatPriceCentsDe(breakdown.displayTotalCents)
              : "0,00 €"}
          </span>
        </button>
      </div>

      <OrderingSlideSheet
        open={cartOpen}
        onRequestClose={() => setCartOpen(false)}
        labelledBy="ordering-cart-title"
      >
        {cartPanel}
      </OrderingSlideSheet>

      <OrderingSlideSheet
        open={customizeItem !== null}
        onRequestClose={() => setCustomizeItem(null)}
        labelledBy="customize-dish-title"
        layer="above"
      >
        {customizeItem ? (
          <div>
            <div className="flex items-start justify-between gap-3">
              <h2
                id="customize-dish-title"
                className="font-serif text-2xl text-stone-950"
              >
                {customizeItem.name}
              </h2>
              <button
                type="button"
                onClick={() => setCustomizeItem(null)}
                className={`shrink-0 rounded-full px-3 py-2 text-sm font-medium text-stone-600 hover:bg-stone-100 ${ORDERING_TOUCH}`}
              >
                Schließen
              </button>
            </div>
            {customizeItem.modifierGroups.map((group) => (
              <div key={group.id} className="mt-4 border-t border-stone-200 pt-4">
                <p className="font-semibold text-stone-900">
                  {group.name}
                  {group.is_required ? " *" : ""}
                </p>
                <ul className="mt-2 space-y-2">
                  {group.options
                    .filter((o) => o.is_available)
                    .map((opt) => {
                      const selected = modifierSelection[group.id]?.includes(opt.id);
                      return (
                        <li key={opt.id}>
                          <label className="flex cursor-pointer items-center justify-between gap-2 text-sm">
                            <span>
                              <input
                                type={group.max_select <= 1 ? "radio" : "checkbox"}
                                name={group.id}
                                checked={selected}
                                onChange={() =>
                                  toggleModifier(group.id, opt.id, group.max_select)
                                }
                                className="mr-2"
                              />
                              {opt.name}
                            </span>
                            {opt.price_cents > 0 ? (
                              <span>+{formatPriceCentsDe(opt.price_cents)}</span>
                            ) : null}
                          </label>
                        </li>
                      );
                    })}
                </ul>
              </div>
            ))}
            <label className="mt-4 block text-sm">
              Hinweis (optional)
              <input
                value={customNote}
                onChange={(e) => setCustomNote(e.target.value)}
                className={ORDERING_FIELD_CLASS}
                placeholder="z. B. ohne Zwiebeln"
              />
            </label>
            <CustomizeQuantity customQty={customQty} setCustomQty={setCustomQty} />
            <button
              type="button"
              onClick={addToCart}
              className={`mt-5 w-full rounded-full bg-red-900 py-3 font-semibold text-amber-50 ${ORDERING_TOUCH}`}
            >
              In den Warenkorb
            </button>
          </div>
        ) : null}
      </OrderingSlideSheet>
    </div>
  );
}

function CustomizeQuantity({
  customQty,
  setCustomQty,
}: {
  customQty: number;
  setCustomQty: (n: number) => void;
}) {
  return (
    <div className="mt-4 flex items-center gap-3">
      <span className="text-sm font-medium">Menge</span>
      <button
        type="button"
        onClick={() => setCustomQty(Math.max(1, customQty - 1))}
        className={`h-9 w-9 rounded-full bg-stone-200 ${ORDERING_TOUCH}`}
      >
        −
      </button>
      <span className="w-8 text-center font-semibold">{customQty}</span>
      <button
        type="button"
        onClick={() => setCustomQty(Math.min(99, customQty + 1))}
        className={`h-9 w-9 rounded-full bg-stone-200 ${ORDERING_TOUCH}`}
      >
        +
      </button>
    </div>
  );
}

type CartPanelProps = {
  cart: StoredCart;
  itemsById: Map<string, CatalogMenuItem & { categoryName: string }>;
  breakdown: CheckoutBreakdown | null;
  deliveryZone: OrderingStorefrontPayload["deliveryZones"][0] | null;
  deliveryZones: OrderingStorefrontPayload["deliveryZones"];
  pickupEnabled: boolean;
  deliveryEnabled: boolean;
  onFulfillment: (mode: FulfillmentType) => void;
  cartHasFulfillmentConflict: boolean;
  onDeliveryZone: (id: string) => void;
  customerName: string;
  setCustomerName: (v: string) => void;
  customerPhone: string;
  setCustomerPhone: (v: string) => void;
  customerEmail: string;
  setCustomerEmail: (v: string) => void;
  customerNotes: string;
  setCustomerNotes: (v: string) => void;
  street: string;
  setStreet: (v: string) => void;
  houseNumber: string;
  setHouseNumber: (v: string) => void;
  postalCode: string;
  setPostalCode: (v: string) => void;
  city: string;
  setCity: (v: string) => void;
  floorNotes: string;
  setFloorNotes: (v: string) => void;
  requestedTimeType: "asap" | "scheduled";
  setRequestedTimeType: (v: "asap" | "scheduled") => void;
  requestedForIso: string;
  setRequestedForIso: (v: string) => void;
  timeSlots: { iso: string; label: string }[];
  paymentMethod: PaymentMethod;
  setPaymentMethod: (v: PaymentMethod) => void;
  etaMinutes: number;
  restaurantName: string;
  globalMinOrderCents: number;
  honeypot: string;
  setHoneypot: (v: string) => void;
  submitError: string | null;
  submitting: boolean;
  onSubmit: () => void;
  onUpdateLine: (key: string, quantity: number) => void;
};

function FulfillmentChoice({
  cart,
  pickupEnabled,
  deliveryEnabled,
  onFulfillment,
}: {
  cart: StoredCart;
  pickupEnabled: boolean;
  deliveryEnabled: boolean;
  onFulfillment: (mode: FulfillmentType) => void;
}) {
  if (pickupEnabled && deliveryEnabled) {
    return (
      <fieldset>
        <legend className="font-medium text-stone-900">Bestellart</legend>
        <div className="mt-2 grid grid-cols-2 gap-1 rounded-xl bg-stone-100 p-1">
          <button
            type="button"
            onClick={() => onFulfillment("pickup")}
            className={`${ORDERING_TOUCH} inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
              cart.fulfillment === "pickup"
                ? "bg-white text-red-900 shadow-sm"
                : "text-stone-600"
            }`}
          >
            <IconPickup className="h-[1.125rem] w-[1.125rem] shrink-0" />
            Abholung
          </button>
          <button
            type="button"
            onClick={() => onFulfillment("delivery")}
            className={`${ORDERING_TOUCH} inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
              cart.fulfillment === "delivery"
                ? "bg-white text-red-900 shadow-sm"
                : "text-stone-600"
            }`}
          >
            <IconDelivery className="h-[1.125rem] w-[1.125rem] shrink-0" />
            Lieferung
          </button>
        </div>
      </fieldset>
    );
  }
  if (pickupEnabled) {
    return (
      <p className="flex items-center gap-2 text-sm text-stone-700">
        <IconPickup className="h-4 w-4 shrink-0 text-red-900" />
        <span>
          <span className="font-medium text-stone-900">Bestellart:</span> Abholung
        </span>
      </p>
    );
  }
  if (deliveryEnabled) {
    return (
      <p className="flex items-center gap-2 text-sm text-stone-700">
        <IconDelivery className="h-4 w-4 shrink-0 text-red-900" />
        <span>
          <span className="font-medium text-stone-900">Bestellart:</span> Lieferung
        </span>
      </p>
    );
  }
  return null;
}

function formatFeeLabel(cents: number): string {
  return cents === 0 ? "Kostenlos" : formatPriceCentsDe(cents);
}

function CartPanel(props: CartPanelProps) {
  const { cart, breakdown, deliveryZones, deliveryZone } = props;
  const paymentOptions: { id: PaymentMethod; label: string }[] =
    cart.fulfillment === "pickup"
      ? [
          { id: "cash_pickup", label: "Barzahlung bei Abholung" },
          { id: "card_pickup", label: "Kartenzahlung bei Abholung" },
        ]
      : [
          { id: "cash_delivery", label: "Barzahlung bei Lieferung" },
          { id: "card_delivery", label: "Kartenzahlung bei Lieferung" },
        ];

  return (
    <div className="space-y-4">
      <h2
        id="ordering-cart-title"
        className="font-serif text-xl font-medium text-stone-950"
      >
        Deine Bestellung
      </h2>
      {cart.lines.length === 0 ? (
        <p className="text-sm text-stone-600">Noch keine Gerichte im Warenkorb.</p>
      ) : (
        <ul className="space-y-3 text-sm">
          {cart.lines.map((line) => {
            const item = props.itemsById.get(line.menuItemId);
            if (!item) return null;
            const lineWarning = fulfillmentLineWarning(item, cart.fulfillment);
            return (
              <li key={line.key} className="border-b border-stone-100 pb-2">
                <div className="flex justify-between gap-2 font-medium">
                  <span>
                    {line.quantity}× {item.name}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => props.onUpdateLine(line.key, line.quantity - 1)}
                      className={`h-7 w-7 rounded bg-stone-100 ${ORDERING_TOUCH}`}
                    >
                      −
                    </button>
                    <button
                      type="button"
                      onClick={() => props.onUpdateLine(line.key, line.quantity + 1)}
                      className={`h-7 w-7 rounded bg-stone-100 ${ORDERING_TOUCH}`}
                    >
                      +
                    </button>
                  </div>
                </div>
                {line.note ? <p className="text-stone-500">Notiz: {line.note}</p> : null}
                {lineWarning ? (
                  <p className="mt-1 text-xs font-medium text-red-800">{lineWarning}</p>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}

      {breakdown ? (
        <>
          <dl className="space-y-1 border-t border-stone-200 pt-3 text-sm">
            <div className="flex justify-between gap-3">
              <dt>Zwischensumme</dt>
              <dd>{formatPriceCentsDe(breakdown.subtotalCents)}</dd>
            </div>
            {breakdown.deliveryFeeState.kind === "pickup" ? (
              <div className="flex justify-between gap-3">
                <dt>Abholung</dt>
                <dd>{formatFeeLabel(0)}</dd>
              </div>
            ) : null}
            {breakdown.deliveryFeeState.kind === "pending" ? (
              <div className="flex justify-between gap-3">
                <dt>Liefergebühr</dt>
                <dd className="text-right text-stone-600">
                  {deliveryZone
                    ? `ca. ${formatFeeLabel(deliveryZone.fee_cents)} (nach PLZ)`
                    : "wird nach PLZ berechnet"}
                </dd>
              </div>
            ) : null}
            {breakdown.deliveryFeeState.kind === "unavailable" ? (
              <div className="flex justify-between gap-3">
                <dt>Liefergebühr</dt>
                <dd className="text-right font-medium text-red-800">
                  PLZ nicht im Liefergebiet
                </dd>
              </div>
            ) : null}
            {breakdown.deliveryFeeState.kind === "fee" ? (
              <div className="flex justify-between gap-3">
                <dt>Liefergebühr</dt>
                <dd>{formatFeeLabel(breakdown.deliveryFeeState.cents)}</dd>
              </div>
            ) : null}
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-t border-stone-200/80 pt-2 font-semibold text-stone-950">
              <dt>Gesamt</dt>
              <dd className="text-right">
                {formatPriceCentsDe(breakdown.displayTotalCents)}
                {breakdown.displayTotalHint ? (
                  <span className="ml-1 text-xs font-normal text-stone-600">
                    {breakdown.displayTotalHint}
                  </span>
                ) : null}
              </dd>
            </div>
            {!breakdown.minOrderMet ? (
              <p className="text-amber-900">
                Mindestbestellwert:{" "}
                {formatPriceCentsDe(breakdown.effectiveMinOrderCents)}
              </p>
            ) : null}
          </dl>

          {cart.fulfillment === "pickup" ? (
            <div className="rounded-xl bg-stone-50 px-3 py-2.5 text-xs leading-relaxed text-stone-700">
              <p className="font-medium text-stone-900">Abholung bei {props.restaurantName}</p>
              <p className="mt-1">
                Vorbereitung ca. {props.etaMinutes} Min. Du zahlst bar oder mit Karte bei
                Abholung.
              </p>
            </div>
          ) : (
            <div className="rounded-xl bg-stone-50 px-3 py-2.5 text-xs leading-relaxed text-stone-700">
              <p className="font-medium text-stone-900">Lieferung zu dir</p>
              <p className="mt-1">
                Lieferzeit ca. {props.etaMinutes} Min. Zahlung bar oder mit Karte bei Lieferung.
              </p>
              {deliveryZone ? (
                <p className="mt-1">
                  Mindestbestellwert in diesem Gebiet:{" "}
                  {formatPriceCentsDe(
                    Math.max(props.globalMinOrderCents, deliveryZone.min_order_cents),
                  )}
                </p>
              ) : props.globalMinOrderCents > 0 ? (
                <p className="mt-1">
                  Mindestbestellwert: {formatPriceCentsDe(props.globalMinOrderCents)}
                </p>
              ) : null}
              {breakdown.deliveryFeeState.kind === "unavailable" ? (
                <p className="mt-2 font-medium text-red-800">
                  Für diese PLZ liefern wir leider nicht. Bitte prüfe Liefergebiet und PLZ
                  oder wähle Abholung.
                </p>
              ) : null}
            </div>
          )}
        </>
      ) : cart.lines.length > 0 ? (
        <p className="border-t border-stone-200 pt-3 text-sm text-stone-600">
          Preise werden berechnet…
        </p>
      ) : null}

      {props.cartHasFulfillmentConflict ? (
        <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-900">
          Einige Gerichte passen nicht zu deiner Bestellart. Bitte entferne sie oder
          wähle eine andere Bestellart.
        </p>
      ) : null}

      <div className="space-y-3 border-t border-stone-200 pt-3 text-sm">
        <FulfillmentChoice
          cart={cart}
          pickupEnabled={props.pickupEnabled}
          deliveryEnabled={props.deliveryEnabled}
          onFulfillment={props.onFulfillment}
        />

        <label className="block">
          Name *
          <input
            required
            value={props.customerName}
            onChange={(e) => props.setCustomerName(e.target.value)}
            className={ORDERING_FIELD_CLASS}
          />
        </label>
        <label className="block">
          Telefon *
          <input
            required
            value={props.customerPhone}
            onChange={(e) => props.setCustomerPhone(e.target.value)}
            className={ORDERING_FIELD_CLASS}
          />
        </label>
        <label className="block">
          E-Mail (optional)
          <input
            type="email"
            value={props.customerEmail}
            onChange={(e) => props.setCustomerEmail(e.target.value)}
            className={ORDERING_FIELD_CLASS}
          />
        </label>

        {cart.fulfillment === "delivery" ? (
          <>
            <label className="block">
              Liefergebiet *
              <select
                value={cart.deliveryZoneId}
                onChange={(e) => props.onDeliveryZone(e.target.value)}
                className={ORDERING_FIELD_CLASS}
              >
                <option value="">Bitte wählen</option>
                {deliveryZones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.name}
                    {z.postal_code ? ` (${z.postal_code})` : ""}
                  </option>
                ))}
              </select>
            </label>
            <div className="grid grid-cols-3 gap-2">
              <label className="col-span-2 block">
                Straße *
                <input
                  value={props.street}
                  onChange={(e) => props.setStreet(e.target.value)}
                  className={ORDERING_FIELD_CLASS}
                />
              </label>
              <label className="block">
                Nr. *
                <input
                  value={props.houseNumber}
                  onChange={(e) => props.setHouseNumber(e.target.value)}
                  className={ORDERING_FIELD_CLASS}
                />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                PLZ *
                <input
                  value={props.postalCode}
                  onChange={(e) => props.setPostalCode(e.target.value)}
                  className={ORDERING_FIELD_CLASS}
                />
              </label>
              <label className="block">
                Ort *
                <input
                  value={props.city}
                  onChange={(e) => props.setCity(e.target.value)}
                  className={ORDERING_FIELD_CLASS}
                />
              </label>
            </div>
            <label className="block">
              Etage / Klingel (optional)
              <input
                value={props.floorNotes}
                onChange={(e) => props.setFloorNotes(e.target.value)}
                className={ORDERING_FIELD_CLASS}
              />
            </label>
          </>
        ) : null}

        <fieldset>
          <legend className="font-medium">Zeitpunkt</legend>
          <label className="mt-2 flex items-center gap-2">
            <input
              type="radio"
              checked={props.requestedTimeType === "asap"}
              onChange={() => props.setRequestedTimeType("asap")}
            />
            So schnell wie möglich (ca. {props.etaMinutes} Min.)
          </label>
          <label className="mt-2 flex items-center gap-2">
            <input
              type="radio"
              checked={props.requestedTimeType === "scheduled"}
              onChange={() => props.setRequestedTimeType("scheduled")}
            />
            Wunschuhrzeit (heute)
          </label>
          {props.requestedTimeType === "scheduled" ? (
            props.timeSlots.length === 0 ? (
              <p className="mt-2 text-sm leading-relaxed text-stone-600">
                Für heute sind keine weiteren Zeitfenster mehr verfügbar. Bitte
                wähle „So schnell wie möglich“, falls wir noch geöffnet haben.
              </p>
            ) : (
              <select
                value={props.requestedForIso}
                onChange={(e) => props.setRequestedForIso(e.target.value)}
                className={ORDERING_FIELD_CLASS}
                aria-label="Uhrzeit für heute"
              >
                <option value="">Uhrzeit wählen</option>
                {props.timeSlots.map((s) => (
                  <option key={s.iso} value={s.iso}>
                    {s.label}
                  </option>
                ))}
              </select>
            )
          ) : null}
        </fieldset>

        <fieldset>
          <legend className="font-medium">Zahlung</legend>
          {paymentOptions.map((opt) => (
            <label key={opt.id} className="mt-2 flex items-center gap-2">
              <input
                type="radio"
                checked={props.paymentMethod === opt.id}
                onChange={() => props.setPaymentMethod(opt.id)}
              />
              {opt.label}
            </label>
          ))}
        </fieldset>

        <label className="block">
          Anmerkungen zur Bestellung
          <textarea
            value={props.customerNotes}
            onChange={(e) => props.setCustomerNotes(e.target.value)}
            rows={2}
            className={ORDERING_FIELD_CLASS}
          />
        </label>

        <div className="hidden" aria-hidden>
          <input
            tabIndex={-1}
            autoComplete="off"
            value={props.honeypot}
            onChange={(e) => props.setHoneypot(e.target.value)}
          />
        </div>

        <p className="text-xs leading-relaxed text-stone-600">
          Mit Absenden akzeptierst du unsere{" "}
          <Link href="/agb" className="text-red-900 underline">
            AGB
          </Link>{" "}
          und{" "}
          <Link href="/privacy" className="text-red-900 underline">
            Datenschutzerklärung
          </Link>
          . Beim Kauf von verderblichen Lebensmitteln ist kein Widerrufsrecht nach § 312g Abs. 2 Nr. 2 BGB.
          Preise inkl. gesetzlicher MwSt.
        </p>

        {props.submitError ? (
          <p className="text-sm font-medium text-red-800">{props.submitError}</p>
        ) : null}

        <button
          type="button"
          disabled={
            props.submitting ||
            props.cartHasFulfillmentConflict ||
            !breakdown?.checkoutReady ||
            cart.lines.length === 0
          }
          onClick={props.onSubmit}
          className={`w-full rounded-full bg-red-900 py-3 text-sm font-semibold text-amber-50 disabled:opacity-50 ${ORDERING_TOUCH}`}
        >
          {props.submitting
            ? "Wird gesendet…"
            : breakdown
              ? `Zahlungspflichtig bestellen · ${formatPriceCentsDe(breakdown.displayTotalCents)}`
              : "Zahlungspflichtig bestellen"}
        </button>
      </div>
    </div>
  );
}