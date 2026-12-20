"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { isBodyScrollLockActive } from "@/components/ordering/body-scroll-lock";
import type { CheckoutSheetEntry } from "@/components/ordering/OrderingCheckoutFlow";
import { OrderingReservationCheckout } from "@/components/ordering/OrderingCheckoutFlow";
import { OrderingOrderCheckout } from "@/components/ordering/OrderingOrderCheckout";
import { useIsLgUp } from "@/components/ordering/use-is-lg-up";
import {
  ORDERING_QTY_MINUS_BTN,
  ORDERING_QTY_PLUS_BTN,
} from "@/components/ordering/ordering-quantity-buttons";
import { OrderingCategoryScroller } from "@/components/ordering/OrderingCategoryScroller";
import { OrderingMenuItem } from "@/components/ordering/OrderingMenuItem";
import { OrderingMenuSearch } from "@/components/ordering/OrderingMenuSearch";
import { ActiveOrderHeaderButton } from "@/components/ordering/ActiveOrderHeaderButton";
import { IconBack } from "@/components/ordering/ordering-icons";
import { OrderingPauseNotice } from "@/components/ordering/ordering-pause-notice";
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
import { saveActiveOrder } from "@/lib/ordering/active-order-storage";
import { computeCheckoutBreakdown } from "@/lib/ordering/pricing";
import type { CatalogMenuItem } from "@/lib/ordering/catalog";
import { generateTimeSlots } from "@/lib/ordering/slots";
import type {
  CheckoutPaymentMode,
  FulfillmentType,
  PlaceOrderInput,
} from "@/lib/ordering/types";
import { getHeaderBrand } from "@/lib/brand-name";
import { ORDERING_MOBILE_FLOATING_ABOVE_CART_CLASS } from "@/lib/ordering/ordering-mobile-layout";
import type { OpenStatusResult } from "@/lib/open-status";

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

function orderingStatusLabel(status: OpenStatusResult) {
  switch (status.state) {
    case "open":
      return `${status.open}–${status.close}`;
    case "closed":
      return "Geschlossen";
    case "unknown":
      return "Öffnungszeiten";
    default: {
      const exhaustive: never = status;
      return exhaustive;
    }
  }
}

function orderingStatusTone(status: OpenStatusResult) {
  switch (status.state) {
    case "open":
      return {
        text: "text-emerald-800",
        dot: "bg-emerald-600",
      };
    case "closed":
      return {
        text: "text-rose-700",
        dot: "bg-rose-500",
      };
    case "unknown":
      return {
        text: "text-amber-900",
        dot: "bg-amber-500",
      };
    default: {
      const exhaustive: never = status;
      return exhaustive;
    }
  }
}

function OrderingHeaderStatus({
  status,
  className = "",
}: {
  status: OpenStatusResult;
  className?: string;
}) {
  const tone = orderingStatusTone(status);
  const label = orderingStatusLabel(status);

  return (
    <p
      className={`inline-flex min-w-0 items-center gap-1.5 text-xs font-medium sm:gap-2 sm:text-sm ${tone.text} ${className}`}
      role="status"
    >
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full sm:h-2 sm:w-2 ${tone.dot}`} aria-hidden />
      <span className="min-w-0 truncate">
        {status.state === "open" ? (
          <>
            <span className="tabular-nums lg:hidden">{label}</span>
            <span className="hidden tabular-nums lg:inline">Geöffnet · {label}</span>
          </>
        ) : (
          label
        )}
      </span>
    </p>
  );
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

export function OrderingStorefront({
  data,
  showAdminPreviewBanner = false,
  cspNonce,
}: {
  data: OrderingStorefrontPayload;
  showAdminPreviewBanner?: boolean;
  cspNonce?: string;
}) {
  const router = useRouter();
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
  const [sheetEntry, setSheetEntry] = useState<CheckoutSheetEntry>("order");

  const isLgUp = useIsLgUp();
  const [menuToolbarScrolled, setMenuToolbarScrolled] = useState(false);

  const openCheckoutSheet = useCallback(
    (entry: CheckoutSheetEntry) => {
      setSheetEntry(entry);
      if (entry === "reservation" || !isLgUp) {
        setCartOpen(true);
      }
    },
    [isLgUp],
  );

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
  const [checkoutPaymentMode, setCheckoutPaymentMode] =
    useState<CheckoutPaymentMode>("cash");
  const paypalClientId = process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID?.trim() || null;
  const [honeypot, setHoneypot] = useState("");

  useEffect(() => {
    const stored = loadCart();
    const fulfillment = resolveFulfillment(stored.fulfillment, data.settings);
    queueMicrotask(() => setCart({ ...stored, fulfillment }));
    queueMicrotask(() => setCheckoutPaymentMode("cash"));
  }, [data.settings]);

  useEffect(() => {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  }, [cart]);

  const setFulfillment = (fulfillment: FulfillmentType) => {
    setCart((prev) => ({ ...prev, fulfillment }));
  };

  const setDeliveryZoneId = useCallback((deliveryZoneId: string) => {
    setCart((prev) => ({ ...prev, deliveryZoneId }));
  }, []);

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

  const cashPaymentMethod =
    cart.fulfillment === "pickup" ? "cash_pickup" : "cash_delivery";
  const onlinePaymentMethod =
    cart.fulfillment === "pickup" ? "online_pickup" : "online_delivery";

  const buildPlaceOrderBody = useCallback((): PlaceOrderInput => {
    return {
      fulfillmentType: cart.fulfillment,
      paymentMethod:
        checkoutPaymentMode === "online" ? onlinePaymentMethod : cashPaymentMethod,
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
    };
  }, [
    cart,
    checkoutPaymentMode,
    cashPaymentMethod,
    onlinePaymentMethod,
    requestedTimeType,
    requestedForIso,
    customerName,
    customerPhone,
    customerEmail,
    customerNotes,
    street,
    houseNumber,
    postalCode,
    city,
    floorNotes,
    honeypot,
  ]);

  const validateCheckoutCustomerFields = useCallback((): string | null => {
    const name = customerName.trim();
    const phone = customerPhone.replace(/[\s()-]/g, "").trim();
    if (name.length < 2) {
      return "Bitte gib deinen Namen an (mindestens 2 Zeichen).";
    }
    if (phone.length < 6) {
      return "Bitte gib eine gültige Telefonnummer an.";
    }
    const email = customerEmail.trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return "Bitte gib eine gültige E-Mail-Adresse an.";
    }
    if (cart.fulfillment === "delivery") {
      if (!street.trim() || !houseNumber.trim() || !postalCode.trim() || !city.trim()) {
        return "Bitte gib die Lieferadresse vollständig an.";
      }
      if (!cart.deliveryZoneId || breakdown?.deliveryFeeState.kind === "unavailable") {
        return "Lieferung ist für diese PLZ nicht verfügbar.";
      }
      if (breakdown && !breakdown.minOrderMet) {
        return "Der Mindestbestellwert ist noch nicht erreicht.";
      }
    }
    if (cartHasFulfillmentConflict) {
      return "Bitte entferne Gerichte, die für deine Bestellart nicht verfügbar sind.";
    }
    if (!breakdown?.checkoutReady) {
      return "Bitte vervollständige die Bestellung.";
    }
    if (
      requestedTimeType === "scheduled" &&
      (timeSlots.length === 0 || !requestedForIso)
    ) {
      return "Bitte wähle eine gültige Wunschuhrzeit.";
    }
    return null;
  }, [
    customerName,
    customerPhone,
    customerEmail,
    cart,
    street,
    houseNumber,
    postalCode,
    city,
    breakdown,
    cartHasFulfillmentConflict,
    requestedTimeType,
    timeSlots.length,
    requestedForIso,
  ]);

  const completeOrderRedirect = useCallback(
    (input: { publicToken: string; orderNumber: string }) => {
      localStorage.removeItem(CART_STORAGE_KEY);
      saveActiveOrder({
        token: input.publicToken,
        orderNumber: input.orderNumber,
      });
      router.push(`/bestellung/${input.publicToken}`);
    },
    [router],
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

  const adjustSimpleItemQty = useCallback((item: CatalogMenuItem, delta: number) => {
    const key = lineKey(item.id, [], "");
    setCart((prev) => {
      const existing = prev.lines.find((l) => l.key === key);
      if (!existing) return prev;
      const nextQty = existing.quantity + delta;
      if (nextQty <= 0) {
        return {
          ...prev,
          lines: prev.lines.filter((l) => l.key !== key),
        };
      }
      return {
        ...prev,
        lines: prev.lines.map((l) =>
          l.key === key ? { ...l, quantity: nextQty } : l,
        ),
      };
    });
  }, []);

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
    if (!isLgUp) {
      setSheetEntry("order");
      setCartOpen(true);
    }
  };

  const noticeMessage = data.settings.pause_message?.trim() || null;
  const brand = getHeaderBrand();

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
    if (checkoutPaymentMode === "online") {
      return;
    }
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
        body: JSON.stringify(buildPlaceOrderBody()),
      });
      const json = (await res.json()) as {
        error?: string;
        redirectUrl?: string;
        orderNumber?: string;
        publicToken?: string;
      };
      if (!res.ok) {
        setSubmitError(json.error ?? "Bestellung fehlgeschlagen.");
        return;
      }
      localStorage.removeItem(CART_STORAGE_KEY);
      if (json.publicToken && json.orderNumber) {
        saveActiveOrder({
          token: json.publicToken,
          orderNumber: json.orderNumber,
        });
      }
      router.push(json.redirectUrl ?? "/");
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

  useEffect(() => {
    if (!isLgUp) {
      queueMicrotask(() => setMenuToolbarScrolled(false));
      return;
    }
    const onScroll = () => {
      setMenuToolbarScrolled(window.scrollY > 12);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [isLgUp]);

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

  return (
    <div className="ordering-ui min-h-svh bg-[#faf7f2] text-stone-900">
      {showAdminPreviewBanner ? (
        <div
          className="border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-center text-sm font-medium text-amber-950"
          role="status"
        >
          Admin-Vorschau: Online-Bestellung und Reservierung sind für Gäste
          deaktiviert.
        </div>
      ) : null}
      {noticeMessage ? (
        <OrderingPauseNotice message={noticeMessage} />
      ) : null}
      <header className="relative z-20 border-b border-stone-200/80 bg-[#faf7f2]">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6 lg:max-w-none lg:px-8 xl:px-10 2xl:px-14">
          <h1 className="sr-only">Online bestellen</h1>
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2 sm:gap-3 lg:gap-4">
              <Link
                href="/"
                aria-label="Zur Startseite"
                className={`${ORDERING_TOUCH} group flex min-w-0 shrink items-center gap-2.5 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-900/40 sm:gap-3`}
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-700 shadow-sm transition group-hover:border-stone-300 group-active:bg-stone-50">
                  <IconBack className="h-5 w-5" />
                </span>
                <span className="min-w-0">
                  <span className="block font-serif text-[1.35rem] font-semibold leading-none tracking-tight text-amber-900 sm:text-[1.55rem]">
                    {brand.lead}
                  </span>
                  <span className="mt-1 block truncate font-serif text-[0.78rem] italic leading-none text-stone-500 sm:text-[0.86rem]">
                    {brand.sub}
                  </span>
                </span>
              </Link>
              <OrderingHeaderStatus
                status={data.openStatus}
                className="hidden min-w-0 max-w-[min(100%,14rem)] shrink lg:inline-flex xl:max-w-none"
              />
            </div>

            <div className="flex min-w-0 max-w-[45%] shrink-0 items-center justify-end gap-2 sm:max-w-none">
              <OrderingHeaderStatus
                status={data.openStatus}
                className="max-w-[10.5rem] shrink lg:hidden sm:max-w-[12rem]"
              />
              <ActiveOrderHeaderButton
                tone="ordering"
                responsiveLayout
                className="hidden lg:inline-flex"
              />
            </div>
          </div>

          <OrderingMenuSearch
            value={search}
            onChange={setSearch}
            variant="mobile"
            className="lg:hidden"
          />
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-7xl min-w-0 grid-cols-1 gap-6 px-4 pb-6 sm:px-6 lg:max-w-none lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-8 lg:px-8 lg:py-2 xl:grid-cols-[minmax(0,1fr)_420px] xl:gap-10 xl:px-10 2xl:grid-cols-[minmax(0,1fr)_460px] 2xl:px-14">
        <main className="relative z-0 min-w-0">
          <div
            ref={stickyCategoryBarRef}
            className={`ordering-menu-toolbar sticky top-0 z-40 isolate border-b border-stone-200 bg-[#faf7f2] [transform:translate3d(0,0,0)] max-lg:shadow-[0_1px_0_rgba(28,25,23,0.06)] lg:border-stone-200/70 lg:shadow-none motion-reduce:lg:backdrop-blur-none ${
              menuToolbarScrolled
                ? "ordering-menu-toolbar-scrolled lg:bg-[#faf7f2]/[0.94] lg:backdrop-blur-sm"
                : "lg:bg-[#faf7f2]"
            }`}
          >
            <div className="hidden lg:block lg:pb-1.5 lg:pt-3">
              <OrderingMenuSearch
                value={search}
                onChange={setSearch}
                variant="desktop"
              />
            </div>
            <OrderingCategoryScroller
              scrollRef={categoryTabsRef}
              buttonRefs={categoryButtonRefs}
              categories={filteredCategories}
              activeCategoryId={activeCategory}
              onSelectCategory={scrollToCategory}
            />
          </div>

          <div className="space-y-10 pb-28 pt-4 lg:space-y-12 lg:pb-10 lg:pt-8">
          {filteredCategories.map((cat) => (
            <section
              key={cat.id}
              id={`cat-${cat.id}`}
              className="scroll-mt-20"
              style={{ scrollMarginTop: categoryScrollOffset }}
            >
              <div className="flex flex-wrap items-end gap-2 lg:gap-3">
                <h2 className="font-serif text-3xl font-medium text-stone-950 lg:text-3xl xl:text-4xl">
                  {cat.name}
                </h2>
                <span className="hidden rounded-full bg-stone-200/90 px-2.5 py-0.5 text-sm font-medium tabular-nums text-stone-600 lg:inline-flex lg:text-[15px] xl:px-3 xl:py-1 xl:text-base">
                  {cat.items.length}
                </span>
              </div>
              {cat.description ? (
                <p className="mt-1 text-stone-600 lg:mt-2 lg:text-base lg:text-stone-600">
                  {cat.description}
                </p>
              ) : null}
              <ul className="mt-4 max-lg:divide-y max-lg:divide-stone-200/80 max-lg:border-y max-lg:border-stone-200/80 lg:mt-5 lg:grid lg:grid-cols-1 lg:gap-4 xl:grid-cols-2 xl:gap-5 2xl:grid-cols-3 2xl:gap-5">
                {cat.items.map((item) => {
                  const inCartQty = cartQtyByMenuItemId.get(item.id) ?? 0;
                  const isSimpleInCart =
                    inCartQty > 0 && item.modifierGroups.length === 0;
                  return (
                    <OrderingMenuItem
                      key={item.id}
                      item={item}
                      inCartQty={inCartQty}
                      isSimpleInCart={isSimpleInCart}
                      onAddSimple={() => addSimpleItemToCart(item)}
                      onOpenCustomize={() => openCustomize(item)}
                      onAdjustSimpleQty={(delta) => adjustSimpleItemQty(item, delta)}
                    />
                  );
                })}
              </ul>
            </section>
          ))}
          </div>
        </main>

        <OrderingOrderCheckout
          open={cartOpen && sheetEntry === "order"}
          onRequestClose={() => setCartOpen(false)}
          cart={cart}
          itemsById={itemsById}
          breakdown={breakdown}
          deliveryZone={deliveryZone}
          deliveryZones={data.deliveryZones}
          pickupEnabled={data.settings.pickup_enabled}
          deliveryEnabled={data.settings.delivery_enabled}
          openStatus={data.openStatus}
          allowPreorders={data.settings.allow_preorders}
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
          checkoutPaymentMode={checkoutPaymentMode}
          setCheckoutPaymentMode={setCheckoutPaymentMode}
          paypalClientId={paypalClientId}
          cspNonce={cspNonce}
          buildPlaceOrderBody={buildPlaceOrderBody}
          onPayPalPaid={completeOrderRedirect}
          onPayPalInlineError={setSubmitError}
          validateBeforePayPal={validateCheckoutCustomerFields}
          pickupEtaMinutes={data.settings.default_pickup_minutes}
          deliveryEtaMinutes={data.settings.default_delivery_minutes}
          globalMinOrderCents={data.settings.min_order_cents}
          honeypot={honeypot}
          setHoneypot={setHoneypot}
          submitError={submitError}
          submitting={submitting}
          onSubmit={submitOrder}
          onUpdateLine={updateLine}
        />
      </div>

      {!cartOpen && customizeItem === null ? (
        <div
          className={`pointer-events-none fixed right-3 z-40 lg:hidden ${ORDERING_MOBILE_FLOATING_ABOVE_CART_CLASS}`}
        >
          <ActiveOrderHeaderButton
            tone="ordering"
            compact
            className="pointer-events-auto shadow-md"
          />
        </div>
      ) : null}

      <div className="safe-area-pb fixed inset-x-0 bottom-0 z-40 border-t border-stone-200 bg-[#faf7f2]/95 p-3 backdrop-blur lg:hidden">
        <button
          type="button"
          onClick={() => openCheckoutSheet("order")}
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

      <OrderingReservationCheckout
        open={cartOpen && sheetEntry === "reservation"}
        onRequestClose={() => setCartOpen(false)}
        hours={data.hours}
        slotIntervalMinutes={data.settings.slot_interval_minutes}
        restaurant={data.restaurant}
        telHref={data.telHref}
        customerName={customerName}
        setCustomerName={setCustomerName}
        customerPhone={customerPhone}
        setCustomerPhone={setCustomerPhone}
        customerEmail={customerEmail}
        setCustomerEmail={setCustomerEmail}
      />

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
        disabled={customQty <= 1}
        onClick={() => setCustomQty(Math.max(1, customQty - 1))}
        className={ORDERING_QTY_MINUS_BTN}
        aria-label="Menge verringern"
      >
        −
      </button>
      <span className="w-8 text-center font-semibold tabular-nums">{customQty}</span>
      <button
        type="button"
        disabled={customQty >= 99}
        onClick={() => setCustomQty(Math.min(99, customQty + 1))}
        className={ORDERING_QTY_PLUS_BTN}
        aria-label="Menge erhöhen"
      >
        +
      </button>
    </div>
  );
}
