"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "@/components/AppImage";
import { OpenStatusBadge } from "@/components/public/OpenStatusBadge";
import { BrandMark } from "@/components/public/BrandMark";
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
import { computePriceBreakdown } from "@/lib/ordering/pricing";
import type { CatalogMenuItem } from "@/lib/ordering/catalog";
import { generateTimeSlots } from "@/lib/ordering/slots";
import type { FulfillmentType, PaymentMethod } from "@/lib/ordering/types";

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
    try {
      if (cart.lines.length === 0) return null;
      return computePriceBreakdown({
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
      });
    } catch {
      return null;
    }
  }, [cart, catalog, data.settings.min_order_cents, deliveryZone]);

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

  const simpleCartKey = (itemId: string) => lineKey(itemId, [], "");

  const simpleCartQuantity = useCallback(
    (itemId: string) => {
      const key = simpleCartKey(itemId);
      return cart.lines.find((l) => l.key === key)?.quantity ?? 0;
    },
    [cart.lines],
  );

  const setSimpleCartQuantity = useCallback(
    (item: CatalogMenuItem, quantity: number) => {
      const key = simpleCartKey(item.id);
      if (quantity <= 0) {
        updateLine(key, 0);
        return;
      }
      setCart((prev) => {
        const existing = prev.lines.find((l) => l.key === key);
        if (existing) {
          return {
            ...prev,
            lines: prev.lines.map((l) =>
              l.key === key ? { ...l, quantity } : l,
            ),
          };
        }
        const line: StoredCartLine = {
          key,
          menuItemId: item.id,
          quantity,
          note: "",
          modifierOptionIds: [],
        };
        return { ...prev, lines: [...prev.lines, line] };
      });
    },
    [updateLine],
  );

  const openCustomize = (item: CatalogMenuItem) => {
    setCustomizeItem(item);
    setCustomQty(1);
    setCustomNote("");
    const initial: Record<string, string[]> = {};
    for (const g of item.modifierGroups) initial[g.id] = [];
    setModifierSelection(initial);
  };

  const handleMenuItemActivate = useCallback(
    (item: CatalogMenuItem) => {
      if (item.modifierGroups.length > 0) {
        openCustomize(item);
        return;
      }
      setSimpleCartQuantity(item, simpleCartQuantity(item.id) + 1);
    },
    [setSimpleCartQuantity, simpleCartQuantity],
  );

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

  const submitOrder = async () => {
    setSubmitError(null);
    if (cartHasFulfillmentConflict) {
      setSubmitError(
        "Bitte entferne Gerichte, die für deine Bestellart nicht verfügbar sind.",
      );
      return;
    }
    if (!breakdown?.minOrderMet) {
      setSubmitError("Der Mindestbestellwert ist noch nicht erreicht.");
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

  const scrollToCategory = useCallback((id: string) => {
    setActiveCategory(id);
    const target = document.getElementById(`cat-${id}`);
    target?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  useEffect(() => {
    const ids = filteredCategories.map((c) => c.id);
    const elements = ids
      .map((id) => document.getElementById(`cat-${id}`))
      .filter((el): el is HTMLElement => Boolean(el));
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        const top = visible[0]?.target.id;
        if (top?.startsWith("cat-")) {
          setActiveCategory(top.slice(4));
        }
      },
      { rootMargin: "-28% 0px -58% 0px", threshold: 0 },
    );
    for (const el of elements) observer.observe(el);
    return () => observer.disconnect();
  }, [filteredCategories]);

  const etaMinutes =
    cart.fulfillment === "pickup"
      ? data.settings.default_pickup_minutes
      : data.settings.default_delivery_minutes;

  const restaurantName = data.restaurant.name?.trim() || "Pizzeria Adria";
  const coverUrl = data.restaurant.coverImageUrl;

  const warenkorbButton = (
    <button
      type="button"
      onClick={() => setCartOpen(true)}
      className="inline-flex max-w-full shrink-0 items-center gap-2 rounded-full bg-red-900 px-4 py-2.5 text-sm font-semibold text-amber-50 shadow-sm"
    >
      <span>Warenkorb</span>
      <span className="rounded-full bg-amber-100/20 px-2 py-0.5 text-xs font-bold tabular-nums">
        {cartCount}
        {breakdown ? ` · ${formatPriceCentsDe(breakdown.totalCents)}` : ""}
      </span>
    </button>
  );

  const menuSections = (
    <div className="space-y-8 pb-4 lg:space-y-10">
      {filteredCategories.length === 0 ? (
        <p className="py-8 text-center text-sm text-stone-600">
          Keine Gerichte gefunden. Probiere einen anderen Suchbegriff.
        </p>
      ) : null}
      {filteredCategories.map((cat) => (
        <section
          key={cat.id}
          id={`cat-${cat.id}`}
          className="scroll-mt-[10.5rem] lg:scroll-mt-24"
        >
          <h2 className="font-serif text-xl font-medium text-stone-950 sm:text-2xl">
            {cat.name}
          </h2>
          <div className="mt-2 h-px bg-gradient-to-r from-red-900/50 via-red-900/20 to-transparent" />
          {cat.description ? (
            <p className="mt-2 text-sm text-stone-600">{cat.description}</p>
          ) : null}
          <ul className="mt-3">
            {cat.items.map((item, index) => (
              <MenuDishRow
                key={item.id}
                item={item}
                index={index}
                simpleQty={simpleCartQuantity(item.id)}
                onActivate={() => handleMenuItemActivate(item)}
                onSimpleQtyChange={(qty) => setSimpleCartQuantity(item, qty)}
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );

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
      honeypot={honeypot}
      setHoneypot={setHoneypot}
      submitError={submitError}
      submitting={submitting}
      onSubmit={submitOrder}
      onUpdateLine={updateLine}
    />
  );

  return (
    <div className="min-h-svh overflow-x-hidden bg-[#faf7f2] text-stone-900">
      <div className="lg:flex lg:min-h-svh">
        <aside className="hidden lg:flex lg:w-[270px] lg:shrink-0 lg:flex-col lg:border-r lg:border-stone-200/90 lg:bg-[#faf7f2] lg:sticky lg:top-0 lg:h-svh lg:self-start">
          <div className="shrink-0">
            <div className="relative h-36 w-full overflow-hidden">
              <Image
                src={coverUrl}
                alt=""
                fill
                className="object-cover"
                sizes="270px"
                priority
              />
              <div className="absolute inset-0 bg-gradient-to-t from-stone-950/55 via-stone-950/15 to-transparent" />
            </div>
            <div className="relative z-20 -mt-9 flex justify-center">
              <div className="rounded-full bg-[#faf7f2] p-1 shadow-md ring-2 ring-white">
                <BrandMark className="h-16 w-auto max-w-[5.5rem]" priority />
              </div>
            </div>
          </div>
          <div className="shrink-0 px-4 pt-3 pb-3 text-center">
            <Link
              href="/"
              className="text-xs font-medium text-red-900/90 hover:underline"
            >
              Zur Startseite
            </Link>
            <h1 className="mt-2 font-serif text-xl font-medium text-stone-950">
              {restaurantName}
            </h1>
            <div className="mt-2 flex justify-center">
              <OpenStatusBadge status={data.openStatus} />
            </div>
          </div>
          <nav
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-4"
            aria-label="Speisekarten-Kategorien"
          >
            <ul className="space-y-0.5">
              {filteredCategories.map((cat) => {
                const active = activeCategory === cat.id;
                return (
                  <li key={cat.id}>
                    <button
                      type="button"
                      onClick={() => scrollToCategory(cat.id)}
                      className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-2.5 text-left text-sm transition ${
                        active
                          ? "border-l-[3px] border-red-900 bg-red-900/[0.07] font-semibold text-red-950"
                          : "border-l-[3px] border-transparent font-medium text-stone-700 hover:bg-stone-100/90"
                      }`}
                    >
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[11px] font-bold tabular-nums ${
                          active
                            ? "bg-red-900 text-amber-50"
                            : "bg-stone-200/80 text-red-900"
                        }`}
                        aria-hidden
                      >
                        {cat.items.length}
                      </span>
                      <span className="min-w-0 truncate">{cat.name}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
        </aside>

        <div className="min-w-0 flex-1">
          <div className="lg:hidden">
            <div className="relative h-36 w-full overflow-hidden sm:h-40">
              <Image
                src={coverUrl}
                alt=""
                fill
                className="object-cover"
                sizes="100vw"
                priority
              />
              <div className="absolute inset-0 bg-gradient-to-t from-stone-950/60 via-stone-950/20 to-stone-950/10" />
              <Link
                href="/"
                className="absolute top-3 left-3 z-10 rounded-full bg-black/35 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm"
              >
                Zur Startseite
              </Link>
            </div>
            <div className="relative mx-3 overflow-visible">
              <div className="relative z-20 -mt-10 mx-auto flex w-fit justify-center">
                <div className="rounded-full bg-[#faf7f2] p-1 shadow-lg ring-2 ring-white">
                  <BrandMark className="h-14 w-auto max-w-[4.75rem] sm:h-16" priority />
                </div>
              </div>
              <div className="relative z-10 rounded-2xl border border-stone-200/90 bg-white/95 px-4 pt-11 pb-4 text-center shadow-sm backdrop-blur-sm">
                <h1 className="font-serif text-xl font-medium text-stone-950 sm:text-2xl">
                  {restaurantName}
                </h1>
                <div className="mt-2 flex justify-center">
                  <OpenStatusBadge status={data.openStatus} />
                </div>
              </div>
            </div>
          </div>

          <div className="sticky top-0 z-30 border-b border-stone-200/80 bg-[#faf7f2]/95 backdrop-blur-md">
            <div className="mx-auto flex max-w-3xl flex-col gap-3 px-4 py-3 lg:max-w-none lg:flex-row lg:items-center lg:gap-4 lg:px-8">
              <label className="min-w-0 flex-1">
                <span className="sr-only">Menü durchsuchen</span>
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Menü durchsuchen..."
                  className="min-w-0 w-full rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm outline-none ring-amber-800/30 focus:ring-2"
                />
              </label>
              <div className="hidden shrink-0 lg:block">{warenkorbButton}</div>
            </div>
            <div
              ref={categoryTabsRef}
              className="flex gap-4 overflow-x-auto border-t border-stone-200/60 px-4 pb-0 lg:hidden [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {filteredCategories.map((cat) => {
                const active = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => scrollToCategory(cat.id)}
                    className={`shrink-0 border-b-2 py-3 text-sm font-medium transition ${
                      active
                        ? "border-red-900 text-red-950"
                        : "border-transparent text-stone-600"
                    }`}
                  >
                    {cat.name}
                  </button>
                );
              })}
            </div>
          </div>

          <main className="mx-auto max-w-3xl px-4 py-5 pb-28 lg:max-w-none lg:px-8 lg:pb-10">
            {menuSections}
          </main>
        </div>
      </div>

      <div className="safe-area-pb fixed inset-x-0 bottom-0 z-40 border-t border-stone-200 bg-[#faf7f2]/95 p-3 backdrop-blur lg:hidden">
        <button
          type="button"
          onClick={() => setCartOpen(true)}
          className="flex w-full items-center justify-between rounded-2xl bg-red-900 px-4 py-3 text-amber-50"
        >
          <span className="font-semibold">Warenkorb ({cartCount})</span>
          <span className="font-semibold">
            {breakdown ? formatPriceCentsDe(breakdown.totalCents) : "0,00 €"}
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
          <div className="bg-[#fff8f3] lg:bg-transparent">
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
                className="shrink-0 rounded-full px-3 py-2 text-sm font-medium text-stone-600 hover:bg-stone-100"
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
                className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2"
                placeholder="z. B. ohne Zwiebeln"
              />
            </label>
            <CustomizeQuantity customQty={customQty} setCustomQty={setCustomQty} />
            <button
              type="button"
              onClick={addToCart}
              className="mt-5 w-full rounded-full bg-red-900 py-3 font-semibold text-amber-50"
            >
              In den Warenkorb
            </button>
          </div>
        ) : null}
      </OrderingSlideSheet>
    </div>
  );
}

function MenuDishRow({
  item,
  index,
  simpleQty,
  onActivate,
  onSimpleQtyChange,
}: {
  item: CatalogMenuItem;
  index: number;
  simpleQty: number;
  onActivate: () => void;
  onSimpleQtyChange: (quantity: number) => void;
}) {
  const hasModifiers = item.modifierGroups.length > 0;
  const numberLabel = item.item_number?.trim() || `${index + 1}.`;

  const onRowKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onActivate();
    }
  };

  return (
    <li className="border-b border-stone-200/60 py-2.5 last:border-b-0">
      <div
        role="button"
        tabIndex={0}
        onClick={onActivate}
        onKeyDown={onRowKeyDown}
        className="cursor-pointer rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-red-900/40"
      >
        <div className="flex min-w-0 items-end gap-1">
          <span className="shrink-0 text-xs font-semibold tabular-nums text-stone-600 sm:text-sm">
            {numberLabel}
          </span>
          <span className="min-w-0 shrink font-semibold leading-snug text-stone-950">
            {item.name}
          </span>
          <span
            className="mx-0.5 mb-1 min-w-[0.5rem] flex-1 border-b border-dotted border-stone-300"
            aria-hidden
          />
          <span className="shrink-0 text-sm font-bold tabular-nums text-red-900">
            {formatPriceCentsDe(item.price_cents)}
          </span>
          <div
            className="shrink-0 pl-0.5"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
          >
            {!hasModifiers && simpleQty > 0 ? (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-stone-100 p-0.5">
                <button
                  type="button"
                  aria-label="Menge verringern"
                  onClick={() => onSimpleQtyChange(simpleQty - 1)}
                  className="flex h-7 w-7 items-center justify-center rounded-full text-sm font-semibold text-stone-800 hover:bg-white"
                >
                  -
                </button>
                <span className="w-5 text-center text-xs font-bold tabular-nums">
                  {simpleQty}
                </span>
                <button
                  type="button"
                  aria-label="Menge erhöhen"
                  onClick={() => onSimpleQtyChange(simpleQty + 1)}
                  className="flex h-7 w-7 items-center justify-center rounded-full text-sm font-semibold text-stone-800 hover:bg-white"
                >
                  +
                </button>
              </span>
            ) : (
              <button
                type="button"
                aria-label={hasModifiers ? "Gericht anpassen" : "Zum Warenkorb hinzufügen"}
                onClick={onActivate}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-red-900 text-lg font-semibold leading-none text-amber-50"
              >
                +
              </button>
            )}
          </div>
        </div>
        {item.description ? (
          <p className="mt-1 line-clamp-3 pr-10 text-xs leading-relaxed text-stone-600 sm:text-[13px]">
            {item.description}
          </p>
        ) : null}
        {item.allergens || item.additives ? (
          <div className="mt-1.5 flex flex-wrap gap-1.5 pr-8">
            {item.allergens ? (
              <span className="rounded bg-amber-100/90 px-1.5 py-0.5 text-[10px] font-medium text-amber-950 sm:text-[11px]">
                Allergene: {item.allergens}
              </span>
            ) : null}
            {item.additives ? (
              <span className="rounded bg-stone-200/90 px-1.5 py-0.5 text-[10px] font-medium text-stone-800 sm:text-[11px]">
                Zusatzstoffe: {item.additives}
              </span>
            ) : null}
          </div>
        ) : null}
      </div>
    </li>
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
        className="h-9 w-9 rounded-full bg-stone-200"
      >
        −
      </button>
      <span className="w-8 text-center font-semibold">{customQty}</span>
      <button
        type="button"
        onClick={() => setCustomQty(Math.min(99, customQty + 1))}
        className="h-9 w-9 rounded-full bg-stone-200"
      >
        +
      </button>
    </div>
  );
}

type CartPanelProps = {
  cart: StoredCart;
  itemsById: Map<string, CatalogMenuItem & { categoryName: string }>;
  breakdown: ReturnType<typeof computePriceBreakdown> | null;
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
            className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${
              cart.fulfillment === "pickup"
                ? "bg-white text-red-900 shadow-sm"
                : "text-stone-600"
            }`}
          >
            Abholung
          </button>
          <button
            type="button"
            onClick={() => onFulfillment("delivery")}
            className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${
              cart.fulfillment === "delivery"
                ? "bg-white text-red-900 shadow-sm"
                : "text-stone-600"
            }`}
          >
            Lieferung
          </button>
        </div>
      </fieldset>
    );
  }
  if (pickupEnabled) {
    return (
      <p className="text-sm text-stone-700">
        <span className="font-medium text-stone-900">Bestellart:</span> Abholung
      </p>
    );
  }
  if (deliveryEnabled) {
    return (
      <p className="text-sm text-stone-700">
        <span className="font-medium text-stone-900">Bestellart:</span> Lieferung
      </p>
    );
  }
  return null;
}

function CartPanel(props: CartPanelProps) {
  const { cart, breakdown, deliveryZones } = props;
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
                      className="h-7 w-7 rounded bg-stone-100"
                    >
                      −
                    </button>
                    <button
                      type="button"
                      onClick={() => props.onUpdateLine(line.key, line.quantity + 1)}
                      className="h-7 w-7 rounded bg-stone-100"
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
        <dl className="space-y-1 border-t border-stone-200 pt-3 text-sm">
          <div className="flex justify-between">
            <dt>Zwischensumme</dt>
            <dd>{formatPriceCentsDe(breakdown.subtotalCents)}</dd>
          </div>
          {breakdown.deliveryFeeCents > 0 ? (
            <div className="flex justify-between">
              <dt>Liefergebühr</dt>
              <dd>{formatPriceCentsDe(breakdown.deliveryFeeCents)}</dd>
            </div>
          ) : null}
          <div className="flex justify-between font-semibold text-stone-950">
            <dt>Gesamt</dt>
            <dd>{formatPriceCentsDe(breakdown.totalCents)}</dd>
          </div>
          {!breakdown.minOrderMet ? (
            <p className="text-amber-900">
              Mindestbestellwert: {formatPriceCentsDe(breakdown.effectiveMinOrderCents)}
            </p>
          ) : null}
        </dl>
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
            className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2"
          />
        </label>
        <label className="block">
          Telefon *
          <input
            required
            value={props.customerPhone}
            onChange={(e) => props.setCustomerPhone(e.target.value)}
            className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2"
          />
        </label>
        <label className="block">
          E-Mail (optional)
          <input
            type="email"
            value={props.customerEmail}
            onChange={(e) => props.setCustomerEmail(e.target.value)}
            className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2"
          />
        </label>

        {cart.fulfillment === "delivery" ? (
          <>
            <label className="block">
              Liefergebiet *
              <select
                value={cart.deliveryZoneId}
                onChange={(e) => props.onDeliveryZone(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2"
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
                  className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2"
                />
              </label>
              <label className="block">
                Nr. *
                <input
                  value={props.houseNumber}
                  onChange={(e) => props.setHouseNumber(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2"
                />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                PLZ *
                <input
                  value={props.postalCode}
                  onChange={(e) => props.setPostalCode(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2"
                />
              </label>
              <label className="block">
                Ort *
                <input
                  value={props.city}
                  onChange={(e) => props.setCity(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2"
                />
              </label>
            </div>
            <label className="block">
              Etage / Klingel (optional)
              <input
                value={props.floorNotes}
                onChange={(e) => props.setFloorNotes(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2"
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
            Wunschtermin
          </label>
          {props.requestedTimeType === "scheduled" ? (
            <select
              value={props.requestedForIso}
              onChange={(e) => props.setRequestedForIso(e.target.value)}
              className="mt-2 w-full rounded-xl border border-stone-200 px-3 py-2"
            >
              <option value="">Zeitfenster wählen</option>
              {props.timeSlots.map((s) => (
                <option key={s.iso} value={s.iso}>
                  {s.label}
                </option>
              ))}
            </select>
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
            className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2"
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
            !breakdown?.minOrderMet ||
            cart.lines.length === 0
          }
          onClick={props.onSubmit}
          className="w-full rounded-full bg-red-900 py-3 text-sm font-semibold text-amber-50 disabled:opacity-50"
        >
          {props.submitting ? "Wird gesendet..." : "Zahlungspflichtig bestellen"}
        </button>
      </div>
    </div>
  );
}