"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { IconClock, IconDelivery, IconPickup } from "@/components/ordering/ordering-icons";
import { playTrackingStatusChime } from "@/components/ordering/tracking-chime";
import {
  IconTrackingCheck,
  IconTrackingRefresh,
  IconTrackingSoundOff,
  IconTrackingSoundOn,
  TrackingStatusIcon,
} from "@/components/ordering/tracking-icons";
import { formatPriceCentsDe } from "@/lib/format";
import { customerStatusLabel } from "@/lib/ordering/status";
import {
  formatDeliveryAddress,
  formatRequestedTimeDe,
  getActiveStepIndex,
  getTrackingSteps,
  isActiveOrderStatus,
  isCelebratoryStatus,
  isTerminalOrderStatus,
  statusHeadline,
  statusSubtext,
  statusUpdateAnnouncement,
  stepStateAtIndex,
  trackingDocumentTitle,
} from "@/lib/ordering/tracking-lifecycle";
import type { FulfillmentType, OrderStatus } from "@/lib/ordering/types";

type TrackingPayload = {
  orderNumber: string;
  status: OrderStatus;
  statusLabel: string;
  fulfillmentType: FulfillmentType;
  requestedTimeType: string;
  requestedFor: string | null;
  estimatedMinutes: number | null;
  rejectionReason: string | null;
  customerNotes: string | null;
  paymentLabel: string;
  subtotalCents: number;
  deliveryFeeCents: number;
  totalCents: number;
  restaurantPhone: string | null;
  deliveryStreet: string | null;
  deliveryHouseNumber: string | null;
  deliveryPostalCode: string | null;
  deliveryCity: string | null;
  deliveryFloorNotes: string | null;
  items: {
    name: string;
    itemNumber: string | null;
    unitPriceCents: number;
    quantity: number;
    note: string | null;
    modifiers: { group: string; option: string; priceCents: number }[];
  }[];
};

const POLL_MS = 8000;

function formatLastChecked(at: Date): string {
  return new Intl.DateTimeFormat("de-DE", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(at);
}

function TrackingProgressStepper({
  status,
  fulfillment,
  statusVersion,
}: {
  status: OrderStatus;
  fulfillment: FulfillmentType;
  statusVersion: number;
}) {
  if (status === "cancelled") {
    return (
      <div className="mt-8 rounded-2xl border border-red-200 bg-red-50/80 px-4 py-5 text-center">
        <p className="text-sm font-semibold text-red-900">Bestellung storniert</p>
        <p className="mt-1 text-sm text-red-800/90">
          Der Fortschritt wurde angehalten.
        </p>
      </div>
    );
  }

  const steps = getTrackingSteps(fulfillment);
  const activeIndex = getActiveStepIndex(status, fulfillment);

  return (
    <ol className="mt-8 space-y-0" aria-label="Bestellfortschritt">
      {steps.map((step, index) => {
        const state = stepStateAtIndex(index, activeIndex);
        const isLast = index === steps.length - 1;
        return (
          <li key={step.id} className="flex gap-3">
            <div className="flex flex-col items-center">
              <div
                className={
                  "flex size-11 shrink-0 items-center justify-center rounded-full border-2 transition-colors " +
                  (state === "done"
                    ? "border-red-900 bg-red-900 text-amber-50"
                    : state === "current"
                      ? "tracking-step-current border-red-800 bg-[#faf7f2] text-red-900"
                      : "border-stone-300 bg-stone-100 text-stone-400")
                }
                aria-current={state === "current" ? "step" : undefined}
              >
                {state === "done" ? (
                  <IconTrackingCheck className="size-5" />
                ) : (
                  <TrackingStatusIcon status={step.id} className="size-5" />
                )}
              </div>
              {!isLast ? (
                <div
                  className={
                    "my-1 w-0.5 min-h-5 flex-1 rounded-full " +
                    (state === "done" ? "bg-red-800" : "bg-stone-200")
                  }
                  aria-hidden
                />
              ) : null}
            </div>
            <div className={"min-h-11 flex-1 pb-6 " + (isLast ? "pb-0" : "")}>
              <p
                className={
                  "pt-2 text-sm font-semibold " +
                  (state === "current"
                    ? "text-red-950"
                    : state === "done"
                      ? "text-stone-800"
                      : "text-stone-400")
                }
              >
                {step.id === status && state === "current"
                  ? customerStatusLabel(step.id, fulfillment)
                  : step.label}
              </p>
              {state === "current" && statusVersion > 0 ? (
                <p className="sr-only">Aktualisiert</p>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function OrderTrackingView({ token }: { token: string }) {
  const [data, setData] = useState<TrackingPayload | null>(null);
  const [fatalError, setFatalError] = useState<string | null>(null);
  const [pollError, setPollError] = useState(false);
  const [lastCheckedAt, setLastCheckedAt] = useState<Date | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [soundOn, setSoundOn] = useState(false);
  const [statusVersion, setStatusVersion] = useState(0);

  const prevStatusRef = useRef<OrderStatus | null>(null);

  const applyPayload = useCallback(
    (json: TrackingPayload, isFirst: boolean, playSound: boolean) => {
      const prev = prevStatusRef.current;
      if (!isFirst && prev && prev !== json.status) {
        setToast(statusUpdateAnnouncement(json.status, json.fulfillmentType));
        setStatusVersion((v) => v + 1);
        if (playSound) {
          void playTrackingStatusChime();
        }
        window.setTimeout(() => setToast(null), 5000);
      }
      prevStatusRef.current = json.status;
      setData(json);
      setLastCheckedAt(new Date());
      document.title = trackingDocumentTitle(
        json.orderNumber,
        json.status,
        json.fulfillmentType,
      );
    },
    [],
  );

  const fetchOrder = useCallback(
    async (opts?: { manual?: boolean; isFirst?: boolean }) => {
      if (opts?.manual) setRefreshing(true);
      try {
        const res = await fetch(`/api/orders/${token}`, { cache: "no-store" });
        if (!res.ok) {
          if (opts?.isFirst) {
            setFatalError("Bestellung nicht gefunden.");
          } else {
            setPollError(true);
          }
          return;
        }
        const json = (await res.json()) as TrackingPayload;
        applyPayload(json, opts?.isFirst ?? false, soundOn);
        setPollError(false);
        setFatalError(null);
      } catch {
        if (opts?.isFirst) {
          setFatalError("Status konnte nicht geladen werden.");
        } else {
          setPollError(true);
        }
      } finally {
        if (opts?.manual) setRefreshing(false);
      }
    },
    [applyPayload, soundOn, token],
  );

  useEffect(() => {
    let active = true;
    let intervalId: number | undefined;

    async function start() {
      await fetchOrder({ isFirst: true });
      if (!active) return;

      intervalId = window.setInterval(() => {
        if (!active) return;
        const current = prevStatusRef.current;
        if (current && isTerminalOrderStatus(current)) {
          return;
        }
        void fetchOrder();
      }, POLL_MS);
    }

    void start();

    return () => {
      active = false;
      if (intervalId !== undefined) window.clearInterval(intervalId);
    };
  }, [fetchOrder]);

  if (fatalError) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <p className="text-red-900">{fatalError}</p>
        <Link
          href="/"
          className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl px-4 font-medium text-red-900 underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-900"
        >
          Zur Startseite
        </Link>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center text-stone-600">
        <p className="font-medium text-stone-800">Bestellstatus wird geladen</p>
        <p className="mt-2 text-sm">Einen kleinen Moment bitte.</p>
      </div>
    );
  }

  const fulfillment = data.fulfillmentType;
  const active = isActiveOrderStatus(data.status);
  const celebratory = isCelebratoryStatus(data.status);
  const requestedLabel = formatRequestedTimeDe(
    data.requestedTimeType,
    data.requestedFor,
  );
  const deliveryAddress =
    fulfillment === "delivery"
      ? formatDeliveryAddress({
          street: data.deliveryStreet,
          houseNumber: data.deliveryHouseNumber,
          postalCode: data.deliveryPostalCode,
          city: data.deliveryCity,
          floorNotes: data.deliveryFloorNotes,
        })
      : null;

  const tel =
    data.restaurantPhone &&
    `tel:${data.restaurantPhone.replace(/[\s()-]/g, "")}`;

  const FulfillmentIcon = fulfillment === "delivery" ? IconDelivery : IconPickup;

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:py-12">
      {toast ? (
        <div
          role="status"
          aria-live="polite"
          className="tracking-toast-enter fixed inset-x-4 top-4 z-50 mx-auto max-w-md rounded-2xl border border-red-200 bg-white px-4 py-3 text-center text-sm font-semibold text-red-950 shadow-lg sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2"
        >
          {toast}
        </div>
      ) : null}

      <header className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center text-sm font-medium text-red-900 underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-900"
        >
          Zur Startseite
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          {active ? (
            <span className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white/80 px-3 text-xs font-semibold text-stone-700 ring-1 ring-stone-200">
              <span className="relative flex size-2.5">
                <span className="tracking-live-dot absolute inline-flex size-full rounded-full bg-red-700" />
              </span>
              Live-Status
            </span>
          ) : null}
          <button
            type="button"
            onClick={() => void fetchOrder({ manual: true })}
            disabled={refreshing}
            className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-xl bg-white px-3 text-sm font-medium text-red-900 ring-1 ring-stone-200 transition hover:bg-stone-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-900 disabled:opacity-60"
            aria-label="Status aktualisieren"
          >
            <IconTrackingRefresh
              className={
                "size-5 motion-reduce:animate-none " +
                (refreshing ? "animate-spin" : "")
              }
            />
            <span className="hidden sm:inline">Aktualisieren</span>
          </button>
          <button
            type="button"
            onClick={() => setSoundOn((v) => !v)}
            aria-pressed={soundOn}
            className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-xl bg-white px-3 text-sm font-medium text-stone-800 ring-1 ring-stone-200 transition hover:bg-stone-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-900"
          >
            {soundOn ? (
              <IconTrackingSoundOn className="size-5 text-red-900" />
            ) : (
              <IconTrackingSoundOff className="size-5" />
            )}
            <span className="hidden md:inline">Ton bei Änderung</span>
          </button>
        </div>
      </header>

      {pollError ? (
        <p
          role="status"
          className="mt-4 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-950 ring-1 ring-amber-200/80"
        >
          Verbindung kurz unterbrochen. Wir zeigen den letzten bekannten Stand.
        </p>
      ) : null}

      <p className="mt-4 text-xs text-stone-600">
        {lastCheckedAt
          ? `Zuletzt geprüft: ${formatLastChecked(lastCheckedAt)}`
          : null}
      </p>

      <h1 className="mt-2 font-serif text-[clamp(1.75rem,4vw,2.25rem)] font-medium leading-tight text-stone-950">
        Bestellung {data.orderNumber}
      </h1>

      <section
        className={
          "mt-6 rounded-2xl border px-5 py-6 sm:px-6 " +
          (data.status === "cancelled"
            ? "border-red-200 bg-red-50/90"
            : "border-red-900/15 bg-linear-to-br from-white to-[#f5efe6]")
        }
        aria-labelledby="tracking-status-heading"
      >
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <div
            className={
              "tracking-hero-icon-enter flex size-16 shrink-0 items-center justify-center rounded-2xl " +
              (data.status === "cancelled"
                ? "bg-red-100 text-red-900"
                : celebratory
                  ? "bg-red-900 text-amber-50 ring-4 ring-red-900/20"
                  : "bg-red-900 text-amber-50")
            }
            key={`${data.status}-${statusVersion}`}
          >
            <TrackingStatusIcon status={data.status} className="size-9" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red-900/80">
              {data.statusLabel}
            </p>
            <h2
              id="tracking-status-heading"
              className="mt-2 font-serif text-2xl font-medium text-stone-950"
            >
              {statusHeadline(data.status, fulfillment)}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-stone-700">
              {statusSubtext(data.status, fulfillment)}
            </p>
            {data.status === "cancelled" && data.rejectionReason ? (
              <p className="mt-3 text-sm text-red-900">
                Grund: {data.rejectionReason}
              </p>
            ) : null}
            <dl className="mt-4 flex flex-col gap-2 text-sm text-stone-700 sm:flex-row sm:flex-wrap sm:gap-x-6">
              <div className="flex items-center gap-2">
                <FulfillmentIcon className="size-5 shrink-0 text-red-900" aria-hidden />
                <dt className="sr-only">Art</dt>
                <dd className="font-medium">
                  {fulfillment === "delivery" ? "Lieferung" : "Abholung"}
                </dd>
              </div>
              {requestedLabel ? (
                <div className="flex items-center gap-2">
                  <IconClock className="size-5 shrink-0 text-red-900" aria-hidden />
                  <dt className="sr-only">Zeit</dt>
                  <dd>{requestedLabel}</dd>
                </div>
              ) : null}
              {data.estimatedMinutes &&
              (data.status === "confirmed" || data.status === "preparing") ? (
                <div className="flex items-center gap-2">
                  <dt className="font-medium text-stone-800">Geschätzt:</dt>
                  <dd>ca. {data.estimatedMinutes} Min.</dd>
                </div>
              ) : null}
            </dl>
          </div>
        </div>
      </section>

      <TrackingProgressStepper
        status={data.status}
        fulfillment={fulfillment}
        statusVersion={statusVersion}
      />

      <section className="mt-10 border-t border-stone-200 pt-8">
        <h2 className="font-serif text-xl text-stone-950">Lieferung und Zahlung</h2>
        <dl className="mt-4 space-y-3 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-stone-600">Art</dt>
            <dd className="text-right font-medium text-stone-900">
              {fulfillment === "delivery" ? "Lieferung" : "Abholung"}
            </dd>
          </div>
          {deliveryAddress ? (
            <div className="flex justify-between gap-4">
              <dt className="text-stone-600">Adresse</dt>
              <dd className="max-w-[16rem] text-right font-medium text-stone-900">
                {deliveryAddress}
              </dd>
            </div>
          ) : null}
          <div className="flex justify-between gap-4">
            <dt className="text-stone-600">Zahlung</dt>
            <dd className="text-right font-medium text-stone-900">
              {data.paymentLabel}
            </dd>
          </div>
          {data.customerNotes?.trim() ? (
            <div className="flex justify-between gap-4">
              <dt className="text-stone-600">Deine Notiz</dt>
              <dd className="max-w-[16rem] text-right text-stone-900">
                {data.customerNotes.trim()}
              </dd>
            </div>
          ) : null}
        </dl>
      </section>

      <section className="mt-10 border-t border-stone-200 pt-8">
        <h2 className="font-serif text-xl text-stone-950">Deine Gerichte</h2>
        <ul className="mt-4 divide-y divide-stone-100 text-sm">
          {data.items.map((item, idx) => (
            <li key={`${item.name}-${idx}`} className="py-4 first:pt-0">
              <div className="flex justify-between gap-3 font-medium text-stone-900">
                <span>
                  {item.quantity}× {item.name}
                </span>
                <span className="shrink-0 tabular-nums">
                  {formatPriceCentsDe(item.unitPriceCents * item.quantity)}
                </span>
              </div>
              {item.modifiers.map((m) => (
                <p key={m.option} className="mt-1 text-stone-600">
                  + {m.option}
                  {m.priceCents > 0
                    ? ` (${formatPriceCentsDe(m.priceCents)})`
                    : ""}
                </p>
              ))}
              {item.note ? (
                <p className="mt-1 text-stone-600">Notiz: {item.note}</p>
              ) : null}
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-2 border-t border-stone-100 pt-4 text-sm">
          <div className="flex justify-between text-stone-800">
            <dt>Zwischensumme</dt>
            <dd className="tabular-nums">{formatPriceCentsDe(data.subtotalCents)}</dd>
          </div>
          {data.deliveryFeeCents > 0 ? (
            <div className="flex justify-between text-stone-800">
              <dt>Liefergebühr</dt>
              <dd className="tabular-nums">
                {formatPriceCentsDe(data.deliveryFeeCents)}
              </dd>
            </div>
          ) : null}
          <div className="flex justify-between text-base font-semibold text-stone-950">
            <dt>Gesamt</dt>
            <dd className="tabular-nums">{formatPriceCentsDe(data.totalCents)}</dd>
          </div>
        </dl>
      </section>

      <footer className="mt-12 border-t border-stone-200 pt-8 pb-8">
        <p className="text-center text-sm text-stone-600">
          Fragen zur Bestellung? Wir helfen dir gern.
        </p>
        {tel ? (
          <a
            href={tel}
            className="mt-4 flex min-h-12 w-full items-center justify-center rounded-2xl bg-red-900 px-4 font-serif text-lg font-semibold text-amber-50 transition hover:bg-red-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-900"
          >
            Anrufen: {data.restaurantPhone}
          </a>
        ) : null}
        <nav
          className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center sm:gap-6"
          aria-label="Weitere Aktionen"
        >
          <Link
            href="/"
            className="inline-flex min-h-11 items-center justify-center rounded-xl px-4 text-center font-medium text-red-900 underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-900"
          >
            Zur Startseite
          </Link>
          <Link
            href="/bestellen"
            className="inline-flex min-h-11 items-center justify-center rounded-xl px-4 text-center font-medium text-red-900 underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-900"
          >
            Noch etwas bestellen
          </Link>
        </nav>
      </footer>
    </div>
  );
}