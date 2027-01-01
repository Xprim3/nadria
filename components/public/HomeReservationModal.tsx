"use client";

import { PublicInlineReservationForm } from "@/components/public/PublicInlineReservationForm";
import type { OrderingReservationRestaurant } from "@/lib/data/ordering-storefront";
import type { HoursRow } from "@/lib/ordering/hours";
import { useFocusTrap } from "@/lib/public/use-focus-trap";
import { RESERVATION_FORM_ID } from "@/lib/public/reservation-request";
import { cn } from "@/lib/cn";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";

function useIsClient() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

export function HomeReservationModal({
  open,
  onClose,
  telHref,
  hours,
  slotIntervalMinutes,
  restaurant,
}: {
  open: boolean;
  onClose: () => void;
  telHref: string | null;
  hours: HoursRow[];
  slotIntervalMinutes: number;
  restaurant: OrderingReservationRestaurant;
}) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const showConfirmation = useCallback((node: HTMLDivElement | null) => {
    if (!node) return;
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
    node.focus({ preventScroll: true });
  }, []);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const [closing, setClosing] = useState(false);
  const [openCycle, setOpenCycle] = useState(open);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const isClient = useIsClient();

  // Adjust local exit state when the controlled `open` prop changes (no effect setState).
  if (open !== openCycle) {
    setOpenCycle(open);
    if (open) {
      setClosing(false);
    }
  }

  const visible = open && !closing;

  useFocusTrap(panelRef, visible);

  const handleClose = useCallback(() => {
    setClosing(true);
    window.setTimeout(() => {
      onClose();
      const previous = restoreFocusRef.current;
      restoreFocusRef.current = null;
      if (previous && document.contains(previous)) {
        previous.focus({ preventScroll: true });
      }
    }, 180);
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    restoreFocusRef.current = document.activeElement as HTMLElement | null;
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  useEffect(() => {
    if (!visible) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        handleClose();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [visible, handleClose]);

  useEffect(() => {
    if (!visible) return;
    const focusTarget =
      closeButtonRef.current ??
      panelRef.current?.querySelector<HTMLElement>(`#${RESERVATION_FORM_ID}`) ??
      panelRef.current;
    focusTarget?.focus({ preventScroll: true });
  }, [visible]);

  if (!open || !isClient) return null;

  const overlay = (
    <div
      className="public-viewport-overlay flex items-center justify-center overscroll-contain"
      role="presentation"
    >
      <button
        type="button"
        className={cn(
          "absolute inset-0 touch-manipulation bg-[rgba(12,8,6,0.6)] backdrop-blur-[5px]",
          closing
            ? "opacity-0 transition-opacity duration-200 motion-reduce:transition-none"
            : "animate-[home-reservation-overlay-in_200ms_ease-out_forwards] motion-reduce:animate-none motion-reduce:opacity-100",
        )}
        aria-label="Reservierungsdialog schließen"
        onClick={handleClose}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cn(
          "relative z-10 flex h-[100dvh] max-h-[100dvh] w-full flex-col",
          "bg-luxury-dark text-luxury-cream",
          "home-reservation-panel",
          closing
            ? "translate-y-3 opacity-0 transition-[opacity,transform] duration-200 ease-out motion-reduce:transition-none motion-reduce:translate-y-0"
            : "animate-[home-reservation-panel-in_200ms_ease-out_forwards] motion-reduce:animate-none motion-reduce:translate-y-0 motion-reduce:opacity-100",
        )}
      >
        <button
          ref={closeButtonRef}
          type="button"
          onClick={handleClose}
          className="absolute z-20 flex h-10 w-10 touch-manipulation items-center justify-center rounded-full border border-luxury-gold/45 bg-luxury-dark/90 text-luxury-cream shadow-lg transition hover:border-luxury-gold hover:text-luxury-gold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-luxury-gold"
          style={{
            top: "max(0.75rem, env(safe-area-inset-top, 0px))",
            right: "max(0.75rem, env(safe-area-inset-right, 0px))",
          }}
          aria-label="Schließen"
        >
          <svg
            className="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.75}
            aria-hidden
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
          </svg>
        </button>
        <h2 id={titleId} className="sr-only">
          Tisch reservieren
        </h2>
        <div
          ref={scrollRef}
          className="min-h-0 flex-auto overflow-y-auto overscroll-contain"
          style={{
            paddingTop: "var(--reservation-top, max(3.25rem, calc(env(safe-area-inset-top, 0px) + 2.75rem)))",
            paddingRight: "max(1.25rem, env(safe-area-inset-right, 0px))",
            paddingBottom: "max(1.5rem, env(safe-area-inset-bottom, 0px))",
            paddingLeft: "max(1.25rem, env(safe-area-inset-left, 0px))",
          }}
        >
          <div className="mx-auto w-full max-w-3xl pb-4 sm:pb-6">
            <PublicInlineReservationForm
              className="w-full shadow-none"
              hours={hours}
              slotIntervalMinutes={slotIntervalMinutes}
              restaurant={restaurant}
              telHref={telHref}
              customerName={customerName}
              setCustomerName={setCustomerName}
              customerPhone={customerPhone}
              setCustomerPhone={setCustomerPhone}
              customerEmail={customerEmail}
              setCustomerEmail={setCustomerEmail}
              embedded={false}
              confirmationRef={showConfirmation}
              onRequestClose={handleClose}
            />
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(overlay, document.body);
}
