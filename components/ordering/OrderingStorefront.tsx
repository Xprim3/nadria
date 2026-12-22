"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useDeferredValue,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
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
  emptyCart,
  lineKey,
  type StoredCart,
  type StoredCartLine,
} from "@/components/ordering/cart-types";
import type { OrderingStorefrontPayload } from "@/lib/data/ordering-storefront";
import { formatPriceCentsDe } from "@/lib/format";
import { saveActiveOrder } from "@/lib/ordering/active-order-storage";
import {
  createCartPersistGate,
  readStoredCart,
  resetStoredCartAfterSuccessfulOrder,
  writeStoredCart,
} from "@/lib/ordering/cart-storage";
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
  "mt-1 w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-base text-ink shadow-sm outline-none transition-[border-color,box-shadow] focus:border-brand-wine focus:ring-2 focus:ring-brand-wine/20 sm:text-sm";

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

function orderingStatusPublicLabel(status: OpenStatusResult) {
  switch (status.state) {
    case "open":
      return "Geöffnet";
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
        text: "text-status-success-text",
        ping: "bg-status-success-border",
        dot: "bg-status-success-text",
      };
    case "closed":
      return {
        text: "text-status-danger-text",
        ping: "bg-status-danger-border",
        dot: "bg-status-danger-solid",
      };
    case "unknown":
      return {
        text: "text-status-warning-text",
        ping: "bg-status-warning-border",
        dot: "bg-status-warning-text",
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
  const label = orderingStatusPublicLabel(status);

  return (
    <p
      className={`inline-flex min-w-0 shrink-0 items-center gap-2 text-xs font-semibold tracking-tight sm:text-sm ${tone.text} ${className}`}
      role="status"
    >
      <span className="relative inline-flex h-2.5 w-2.5 shrink-0" aria-hidden>
        <span
          className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 motion-reduce:animate-none ${tone.ping}`}
        />
        <span
          className={`relative inline-flex h-2.5 w-2.5 rounded-full ${tone.dot}`}
        />
      </span>
      <span className="min-w-0 truncate">{label}</span>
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
  const cartPersistGateRef = useRef(createCartPersistGate());
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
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
    const stored = readStoredCart();
    cartPersistGateRef.current.completeStorageHydration();
    queueMicrotask(() => {
      if (stored === null) {
        setCart(emptyCart(resolveFulfillment("pickup", data.settings)));
      } else {
        const fulfillment = resolveFulfillment(stored.fulfillment, data.settings);
        setCart({ ...stored, fulfillment });
      }
      setCheckoutPaymentMode("cash");
    });
  }, [data.settings]);

  useEffect(() => {
    if (!cartPersistGateRef.current.shouldPersistToStorage()) return;
    writeStoredCart(cart);
  }, [cart]);

  useEffect(() => {
    const clearIfStorageExpired = () => {
      const stored = readStoredCart();
      if (stored !== null) return;
      setCart((prev) => {
        if (prev.lines.length === 0) return prev;
        return emptyCart(resolveFulfillment(prev.fulfillment, data.settings));
      });
    };

    const onVisibilityChange = () => {
      if (document.visibilityState !== "visible") return;
      clearIfStorageExpired();
    };

    window.addEventListener("focus", clearIfStorageExpired);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.removeEventListener("focus", clearIfStorageExpired);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [data.settings]);

  const setFulfillment = (fulfillment: FulfillmentType) => {
    setCart((prev) => ({ ...prev, fulfillment }));
  };

  const setDeliveryZoneId = useCallback((deliveryZoneId: string) => {
    setCart((prev) => ({ ...prev, deliveryZoneId }));
  }, []);

  const filteredCategories = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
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
  }, [data.categories, deferredSearch]);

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
      const emptyCartState = resetStoredCartAfterSuccessfulOrder(
        resolveFulfillment(cart.fulfillment, data.settings),
      );
      setCart(emptyCartState);
      saveActiveOrder({
        token: input.publicToken,
        orderNumber: input.orderNumber,
      });
      router.push(`/bestellung/${input.publicToken}`);
    },
    [router, cart.fulfillment, data.settings],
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

  const openCustomize = useCallback((item: CatalogMenuItem) => {
    setCustomizeItem(item);
    setCustomQty(1);
    setCustomNote("");
    const initial: Record<string, string[]> = {};
    for (const g of item.modifierGroups) initial[g.id] = [];
    setModifierSelection(initial);
  }, []);

  const handleOpenCustomize = useCallback(
    (itemId: string) => {
      const item = catalog.get(itemId);
      if (item) openCustomize(item);
    },
    [catalog, openCustomize],
  );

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

  const handleAddSimple = useCallback(
    (itemId: string) => {
      const item = catalog.get(itemId);
      if (item) addSimpleItemToCart(item);
    },
    [catalog, addSimpleItemToCart],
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
      if (!json.publicToken || !json.orderNumber) {
        setSubmitError("Bestellung unvollständig. Bitte Support kontaktieren.");
        return;
      }
      completeOrderRedirect({
        publicToken: json.publicToken,
        orderNumber: json.orderNumber,
      });
    } catch {
      setSubmitError("Netzwerkfehler. Bitte erneut versuchen.");
    } finally {
      setSubmitting(false);
    }
  };

  const categoryTabsRef = useRef<HTMLDivElement>(null);
  const categoryButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const stickyCategoryBarRef = useRef<HTMLDivElement>(null);
  const scrollSpySuppressedRef = useRef(false);
  const scrollSpyRafRef = useRef<number | null>(null);
  const activeCategoryRef = useRef(activeCategory);
  const categorySectionTopsRef = useRef<Map<string, number>>(new Map());
  const menuListContainerRef = useRef<HTMLDivElement>(null);
  const categoryOffsetsResizeRafRef = useRef<number | null>(null);
  const pillScrollBehaviorRef = useRef<ScrollBehavior>("auto");

  const [categoryScrollOffset, setCategoryScrollOffset] = useState(64);

  useEffect(() => {
    activeCategoryRef.current = activeCategory;
  }, [activeCategory]);

  const measureCategoryScrollOffset = useCallback(() => {
    const bar = stickyCategoryBarRef.current;
    if (!bar) return;
    setCategoryScrollOffset(Math.ceil(bar.offsetHeight + 12));
  }, []);

  const refreshCategorySectionTops = useCallback(() => {
    const tops = new Map<string, number>();
    for (const cat of filteredCategories) {
      const el = document.getElementById(`cat-${cat.id}`);
      if (el) {
        tops.set(cat.id, el.getBoundingClientRect().top + window.scrollY);
      }
    }
    categorySectionTopsRef.current = tops;
  }, [filteredCategories]);

  useLayoutEffect(() => {
    measureCategoryScrollOffset();
    refreshCategorySectionTops();
    const bar = stickyCategoryBarRef.current;
    if (!bar) return;

    const onLayoutChange = () => {
      measureCategoryScrollOffset();
      refreshCategorySectionTops();
    };

    const ro = new ResizeObserver(onLayoutChange);
    ro.observe(bar);
    window.addEventListener("resize", onLayoutChange);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", onLayoutChange);
    };
  }, [measureCategoryScrollOffset, refreshCategorySectionTops]);

  useLayoutEffect(() => {
    const container = menuListContainerRef.current;
    if (!container) return;

    const scheduleRefreshCategoryTops = () => {
      if (categoryOffsetsResizeRafRef.current !== null) return;
      categoryOffsetsResizeRafRef.current = requestAnimationFrame(() => {
        categoryOffsetsResizeRafRef.current = null;
        refreshCategorySectionTops();
      });
    };

    const ro = new ResizeObserver(scheduleRefreshCategoryTops);
    ro.observe(container);
    return () => {
      ro.disconnect();
      if (categoryOffsetsResizeRafRef.current !== null) {
        cancelAnimationFrame(categoryOffsetsResizeRafRef.current);
      }
    };
  }, [filteredCategories, refreshCategorySectionTops]);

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

  const centerCategoryPill = useCallback(
    (categoryId: string, behavior: ScrollBehavior = "auto") => {
      const container = categoryTabsRef.current;
      const btn = categoryButtonRefs.current[categoryId];
      if (!container || !btn) return;
      const targetLeft =
        btn.offsetLeft - (container.clientWidth - btn.offsetWidth) / 2;
      container.scrollTo({
        left: Math.max(0, targetLeft),
        behavior,
      });
    },
    [],
  );

  const updateActiveCategoryFromScroll = useCallback(() => {
    if (isBodyScrollLockActive()) return;
    if (scrollSpySuppressedRef.current) return;

    const categories = filteredCategories;
    if (categories.length === 0) return;

    const bar = stickyCategoryBarRef.current;
    const activationLine = (bar?.offsetHeight ?? 0) + 24;
    const activationY = window.scrollY + activationLine;
    const tops = categorySectionTopsRef.current;

    const atBottom =
      window.innerHeight + window.scrollY >=
      document.documentElement.scrollHeight - 24;

    let nextId: string;
    if (atBottom) {
      nextId = categories[categories.length - 1]!.id;
    } else {
      let found = categories[0]!.id;
      for (const cat of categories) {
        const sectionTop = tops.get(cat.id);
        if (sectionTop === undefined) continue;
        if (sectionTop <= activationY) {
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
    centerCategoryPill(activeCategory, pillScrollBehaviorRef.current);
    pillScrollBehaviorRef.current = "auto";
  }, [activeCategory, centerCategoryPill]);

  const scrollToCategory = useCallback(
    (id: string) => {
      scrollSpySuppressedRef.current = true;
      pillScrollBehaviorRef.current = "smooth";
      activeCategoryRef.current = id;
      setActiveCategory(id);

      const sectionEl = document.getElementById(`cat-${id}`);
      if (!sectionEl) return;

      const bar = stickyCategoryBarRef.current;
      const offset =
        bar != null
          ? Math.ceil(bar.offsetHeight + 12)
          : categoryScrollOffset;
      const sectionTop =
        sectionEl.getBoundingClientRect().top + window.scrollY;
      categorySectionTopsRef.current.set(id, sectionTop);

      const top = Math.max(0, sectionTop - offset);
      window.scrollTo({ top, behavior: "smooth" });

      let released = false;
      const releaseScrollSpy = () => {
        if (released) return;
        released = true;
        scrollSpySuppressedRef.current = false;
        window.removeEventListener("scrollend", releaseScrollSpy);
      };
      window.addEventListener("scrollend", releaseScrollSpy, { passive: true });
      window.setTimeout(releaseScrollSpy, 1500);
    },
    [categoryScrollOffset],
  );

  return (
    <div className="ordering-ui min-h-svh bg-background text-foreground">
      {showAdminPreviewBanner ? (
        <div
          className="border-b border-status-warning-border bg-status-warning-bg px-4 py-2.5 text-center text-sm font-medium text-status-warning-text"
          role="status"
        >
          Admin-Vorschau: Online-Bestellung und Reservierung sind für Gäste
          deaktiviert.
        </div>
      ) : null}
      {noticeMessage ? (
        <OrderingPauseNotice message={noticeMessage} />
      ) : null}
      <header className="relative z-20 border-b border-border bg-background">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6 lg:max-w-none lg:px-8 xl:px-10 2xl:px-14">
          <h1 className="sr-only">Online bestellen</h1>
          <div className="flex items-center justify-between gap-3">
            <Link
              href="/"
              aria-label="Zur Startseite"
              className={`${ORDERING_TOUCH} group flex min-w-0 items-center gap-2.5 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-wine/40 sm:gap-3`}
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-ink-secondary shadow-sm transition group-hover:border-border-strong group-active:bg-surface-muted">
                <IconBack className="h-5 w-5" />
              </span>
              <span className="min-w-0">
                <span className="block font-serif text-xl font-semibold leading-none tracking-tight text-brand-gold-ink sm:text-2xl">
                  {brand.lead}
                </span>
                <span className="mt-1 block truncate font-serif text-xs italic leading-none text-ink-muted sm:text-sm">
                  {brand.sub}
                </span>
              </span>
            </Link>

            <div className="flex min-w-0 shrink-0 items-center justify-end gap-2">
              <OrderingHeaderStatus status={data.openStatus} />
              <ActiveOrderHeaderButton
                tone="ordering"
                className="max-lg:!hidden"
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
            className={`ordering-menu-toolbar sticky top-0 z-40 isolate border-b border-border bg-background [transform:translate3d(0,0,0)] max-lg:shadow-menu-toolbar lg:border-border/70 lg:shadow-none motion-reduce:lg:backdrop-blur-none ${
              menuToolbarScrolled
                ? "ordering-menu-toolbar-scrolled lg:bg-background/95 lg:backdrop-blur-sm"
                : "lg:bg-background"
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

          <div
            ref={menuListContainerRef}
            className="space-y-10 pb-28 pt-4 lg:space-y-12 lg:pb-10 lg:pt-8"
          >
          {filteredCategories.map((cat) => (
            <section
              key={cat.id}
              id={`cat-${cat.id}`}
              className="scroll-mt-20"
              style={{ scrollMarginTop: categoryScrollOffset }}
            >
              <div className="flex flex-wrap items-end gap-2 lg:gap-3">
                <h2 className="font-serif text-3xl font-medium text-ink lg:text-3xl xl:text-4xl">
                  {cat.name}
                </h2>
                <span className="hidden rounded-full bg-surface-muted px-2.5 py-0.5 text-sm font-medium tabular-nums text-ink-muted lg:inline-flex xl:px-3 xl:py-1 xl:text-base">
                  {cat.items.length}
                </span>
              </div>
              {cat.description ? (
                <p className="mt-1 text-ink-muted lg:mt-2 lg:text-base">
                  {cat.description}
                </p>
              ) : null}
              <ul className="mt-4 max-lg:divide-y max-lg:divide-border max-lg:border-y max-lg:border-border lg:mt-5 lg:grid lg:grid-cols-1 lg:gap-4 xl:grid-cols-2 xl:gap-5 2xl:grid-cols-3 2xl:gap-5">
                {cat.items.map((item) => {
                  const inCartQty = cartQtyByMenuItemId.get(item.id) ?? 0;
                  return (
                    <OrderingMenuItem
                      key={item.id}
                      item={item}
                      inCartQty={inCartQty}
                      onAddSimple={handleAddSimple}
                      onOpenCustomize={handleOpenCustomize}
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
            liveIndicator
            className="pointer-events-auto shadow-md"
          />
        </div>
      ) : null}

      <div className="safe-area-pb fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background p-3 lg:hidden">
        <button
          type="button"
          onClick={() => openCheckoutSheet("order")}
          className={`flex w-full items-center justify-between rounded-2xl bg-brand-wine px-4 py-3 text-brand-gold-soft ${ORDERING_TOUCH}`}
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
                className="font-serif text-2xl text-ink"
              >
                {customizeItem.name}
              </h2>
              <button
                type="button"
                onClick={() => setCustomizeItem(null)}
                className={`shrink-0 rounded-full px-3 py-2 text-sm font-medium text-ink-muted hover:bg-surface-muted ${ORDERING_TOUCH}`}
              >
                Schließen
              </button>
            </div>
            {customizeItem.modifierGroups.map((group) => (
              <div key={group.id} className="mt-4 border-t border-border pt-4">
                <p className="font-semibold text-ink">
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
              className={`mt-5 w-full rounded-full bg-brand-wine py-3 font-semibold text-brand-gold-soft ${ORDERING_TOUCH}`}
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
