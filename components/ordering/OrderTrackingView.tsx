"use client";

import Link from "next/link";
import {
  Fragment,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { IconClock, IconDelivery, IconPickup } from "@/components/ordering/ordering-icons";
import {
  OrderTrackingItemsSummary,
  type OrderTrackingItem,
} from "@/components/ordering/OrderTrackingItemsSummary";
import { OrderingStorefrontHeader } from "@/components/ordering/OrderingStorefrontHeader";
import type { OpenStatusResult } from "@/lib/open-status";
import {
  IconOrderCompleted,
  IconOrderConfirmed,
  IconOrderEnRoute,
  IconOrderPreparing,
  IconOrderReady,
  IconTrackingCheck,
  TrackingStatusIcon,
} from "@/components/ordering/tracking-icons";
import {
  clearActiveOrderIfMatches,
  saveActiveOrder,
  shouldClearActiveOrderForStatus,
} from "@/lib/ordering/active-order-storage";
import {
  formatDeliveryAddress,
  formatRequestedTimeDe,
  isCelebratoryStatus,
  isConnectorAfterMilestoneDone,
  isTerminalOrderStatus,
  milestoneLabel,
  milestoneState,
  statusHeadline,
  statusSubtext,
  statusUpdateAnnouncement,
  trackingDocumentTitle,
  type MilestoneIndex,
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
  customerName: string;
  customerPhone: string;
  paymentLabel: string;
  paymentMethod: string;
  paymentStatus: string | null;
  subtotalCents: number;
  deliveryFeeCents: number;
  totalCents: number;
  restaurantPhone: string | null;
  deliveryStreet: string | null;
  deliveryHouseNumber: string | null;
  deliveryPostalCode: string | null;
  deliveryCity: string | null;
  deliveryFloorNotes: string | null;
  items: OrderTrackingItem[];
};

type ExpiredTrackingPayload = {
  expired: true;
  orderNumber: string;
  restaurantPhone: string | null;
};

const POLL_MS = 8000;

const PRIMARY_LINK_CLASS =
  "inline-flex min-h-11 min-w-[44px] items-center justify-center font-medium text-brand-wine underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-wine";

const PRIMARY_BTN_CLASS =
  "flex min-h-11 w-full touch-manipulation items-center justify-center rounded-full bg-brand-wine px-4 font-semibold text-brand-gold-soft transition-colors hover:bg-brand-wine-hover active:bg-brand-wine-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-wine";

function restaurantTelHref(phone: string | null | undefined): string | null {
  if (!phone?.trim()) return null;
  return `tel:${phone.replace(/[\s()-]/g, "")}`;
}

function formatLastChecked(at: Date): string {
  return new Intl.DateTimeFormat("de-DE", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(at);
}

const MILESTONES: MilestoneIndex[] = [0, 1, 2];

function milestoneStepIcon(
  milestone: MilestoneIndex,
  status: OrderStatus,
  fulfillment: FulfillmentType,
  state: ReturnType<typeof milestoneState>,
) {
  if (state === "done") {
    return <IconTrackingCheck className="size-4 sm:size-[1.125rem]" />;
  }
  if (milestone === 0) {
    return <IconOrderConfirmed className="size-4 sm:size-[1.125rem]" />;
  }
  if (milestone === 1) {
    return <IconOrderPreparing className="size-4 sm:size-[1.125rem]" />;
  }
  if (status === "out_for_delivery") {
    return <IconOrderEnRoute className="size-4 sm:size-[1.125rem]" />;
  }
  if (status === "ready" && fulfillment === "pickup") {
    return <IconOrderReady className="size-4 sm:size-[1.125rem]" />;
  }
  return <IconOrderCompleted className="size-4 sm:size-[1.125rem]" />;
}

function HorizontalMilestoneStepper({
  status,
  fulfillment,
  statusVersion,
}: {
  status: OrderStatus;
  fulfillment: FulfillmentType;
  statusVersion: number;
}) {
  return (
    <div
      className="flex w-full min-w-0 items-start"
      role="list"
      aria-label="Bestellfortschritt"
    >
      {MILESTONES.map((milestone, idx) => {
        const state = milestoneState(milestone, status, fulfillment);
        const label = milestoneLabel(milestone, status, fulfillment);
        const connectorDone =
          idx > 0 &&
          isConnectorAfterMilestoneDone(MILESTONES[idx - 1], status, fulfillment);

        return (
          <Fragment key={milestone}>
            {idx > 0 ? (
              <div
                className="flex min-w-0 flex-1 items-center self-start pt-4"
                aria-hidden
              >
                <div
                  className={
                    "h-0.5 w-full rounded-full " +
                    (connectorDone ? "bg-brand-wine" : "bg-border")
                  }
                />
              </div>
            ) : null}
            <div
              className="flex min-w-0 flex-1 flex-col items-center px-0.5"
              role="listitem"
            >
              <div
                className={
                  "flex size-8 shrink-0 items-center justify-center rounded-full border-2 sm:size-9 " +
                  (state === "done"
                    ? "border-brand-wine bg-brand-wine text-brand-gold-soft"
                    : state === "current"
                      ? "tracking-step-current border-brand-gold-border bg-surface text-brand-wine"
                      : "border-border bg-surface-muted text-ink-subtle")
                }
                aria-current={state === "current" ? "step" : undefined}
                key={
                  state === "current"
                    ? `m-${milestone}-${status}-${statusVersion}`
                    : `m-${milestone}-${state}`
                }
              >
                {milestoneStepIcon(milestone, status, fulfillment, state)}
              </div>
              <p
                className={
                  "mt-1.5 w-full text-center text-[10px] font-semibold leading-tight sm:text-xs " +
                  (state === "current"
                    ? "text-brand-wine-deep"
                    : state === "done"
                      ? "text-ink"
                      : "text-ink-subtle")
                }
              >
                {label}
              </p>
            </div>
          </Fragment>
        );
      })}
    </div>
  );
}

function TrackingShell({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto w-full min-w-0 max-w-6xl px-4 py-5 sm:px-6 sm:py-8 lg:px-8">
      {children}
    </div>
  );
}

function TrackingPageActions({
  tel,
  phoneDisplay,
  className = "",
}: {
  tel: string | null;
  phoneDisplay?: string | null;
  className?: string;
}) {
  return (
    <section
      className={`border-t border-border pt-8 pb-10 sm:pb-12 ${className}`}
      aria-label="Aktionen"
    >
      <p className="text-center text-sm text-ink-secondary sm:text-left">
        Fragen zur Bestellung? Wir helfen dir gern.
      </p>
      {tel ? (
        <a
          href={tel}
          className={`${PRIMARY_BTN_CLASS} mt-4 max-w-md font-serif text-lg sm:mx-0`}
        >
          {phoneDisplay?.trim()
            ? `Anrufen: ${phoneDisplay.trim()}`
            : "Restaurant anrufen"}
        </a>
      ) : null}
      <nav
        className="mt-6 flex flex-col gap-3 sm:max-w-md sm:flex-row sm:flex-wrap sm:gap-6"
        aria-label="Weitere Aktionen"
      >
        <Link href="/bestellen" className={`${PRIMARY_LINK_CLASS} w-full sm:w-auto`}>
          Zur Speisekarte
        </Link>
        <Link href="/" className={`${PRIMARY_LINK_CLASS} w-full sm:w-auto`}>
          Zur Startseite
        </Link>
      </nav>
    </section>
  );
}

function TrackingPageLayout({
  openStatus,
  children,
  actions,
}: {
  openStatus: OpenStatusResult;
  children: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="ordering-ui min-h-svh bg-background text-ink">
      <OrderingStorefrontHeader
        openStatus={openStatus}
        sticky
        srTitle="Bestellstatus"
      />
      <TrackingShell>
        {children}
        {actions}
      </TrackingShell>
    </div>
  );
}

export function OrderTrackingView({
  token,
  openStatus,
}: {
  token: string;
  openStatus: OpenStatusResult;
}) {
  const [data, setData] = useState<TrackingPayload | null>(null);
  const [expired, setExpired] = useState<ExpiredTrackingPayload | null>(null);
  const [fatalError, setFatalError] = useState<string | null>(null);
  const [pollError, setPollError] = useState(false);
  const [lastCheckedAt, setLastCheckedAt] = useState<Date | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [statusVersion, setStatusVersion] = useState(0);

  const prevStatusRef = useRef<OrderStatus | null>(null);
  const stopPollingRef = useRef(false);
  const pollPausedRef = useRef(false);

  const applyPayload = useCallback(
    (json: TrackingPayload, isFirst: boolean) => {
      const prev = prevStatusRef.current;
      if (!isFirst && prev && prev !== json.status) {
        setToast(statusUpdateAnnouncement(json.status, json.fulfillmentType));
        setStatusVersion((v) => v + 1);
        window.setTimeout(() => setToast(null), 5000);
      }
      prevStatusRef.current = json.status;
      setData(json);
      setExpired(null);
      setLastCheckedAt(new Date());
      document.title = trackingDocumentTitle(
        json.orderNumber,
        json.status,
        json.fulfillmentType,
      );
      if (shouldClearActiveOrderForStatus(json.status)) {
        clearActiveOrderIfMatches(token);
      } else {
        saveActiveOrder({
          token,
          orderNumber: json.orderNumber,
        });
      }
    },
    [token],
  );

  const fetchOrder = useCallback(
    async (opts?: { isFirst?: boolean }) => {
      try {
        const res = await fetch(`/api/orders/${token}`, { cache: "no-store" });
        if (res.status === 410) {
          stopPollingRef.current = true;
          const json = (await res.json()) as ExpiredTrackingPayload;
          clearActiveOrderIfMatches(token);
          setExpired(json);
          setData(null);
          setFatalError(null);
          setPollError(false);
          return;
        }
        if (res.status === 404) {
          stopPollingRef.current = true;
          clearActiveOrderIfMatches(token);
          if (opts?.isFirst) {
            setFatalError("Bestellung nicht gefunden.");
          } else {
            setPollError(true);
          }
          return;
        }
        if (!res.ok) {
          if (opts?.isFirst) {
            setFatalError("Bestellung nicht gefunden.");
          } else {
            setPollError(true);
          }
          return;
        }
        const json = (await res.json()) as TrackingPayload;
        applyPayload(json, opts?.isFirst ?? false);
        setPollError(false);
        setFatalError(null);
      } catch {
        if (opts?.isFirst) {
          setFatalError("Status konnte nicht geladen werden.");
        } else {
          setPollError(true);
        }
      }
    },
    [applyPayload, token],
  );

  useEffect(() => {
    let active = true;
    let intervalId: number | undefined;

    const tick = () => {
      if (!active || stopPollingRef.current || pollPausedRef.current) return;
      const current = prevStatusRef.current;
      if (current && isTerminalOrderStatus(current)) {
        return;
      }
      void fetchOrder();
    };

    const onVisibility = () => {
      pollPausedRef.current = document.visibilityState === "hidden";
      if (!pollPausedRef.current && active && !stopPollingRef.current) {
        void fetchOrder();
      }
    };

    async function start() {
      await fetchOrder({ isFirst: true });
      if (!active) return;

      pollPausedRef.current = document.visibilityState === "hidden";
      document.addEventListener("visibilitychange", onVisibility);
      intervalId = window.setInterval(tick, POLL_MS);
    }

    void start();

    return () => {
      active = false;
      document.removeEventListener("visibilitychange", onVisibility);
      if (intervalId !== undefined) window.clearInterval(intervalId);
    };
  }, [fetchOrder]);

  if (expired) {
    const tel = restaurantTelHref(expired.restaurantPhone);
    return (
      <TrackingPageLayout
        openStatus={openStatus}
        actions={
          <TrackingPageActions tel={tel} phoneDisplay={expired.restaurantPhone} />
        }
      >
        <h1 className="font-serif text-2xl font-medium leading-tight text-ink sm:text-3xl">
          Dieser Bestell-Link ist abgelaufen
        </h1>
        <p className="mt-3 max-w-prose text-sm leading-relaxed text-ink-secondary">
          Zu deinem Schutz sind Live-Links zur Bestellverfolgung nur 24 Stunden gültig.
          Danach kann hier keine Detailansicht mehr geladen werden.
        </p>
        <p className="mt-4 text-sm text-ink">
          Bestellnummer:{" "}
          <span className="font-semibold tabular-nums">{expired.orderNumber}</span>
        </p>
      </TrackingPageLayout>
    );
  }

  if (fatalError) {
    return (
      <TrackingPageLayout
        openStatus={openStatus}
        actions={<TrackingPageActions tel={null} />}
      >
        <p className="py-10 text-center text-brand-wine sm:py-16" role="alert">
          {fatalError}
        </p>
      </TrackingPageLayout>
    );
  }

  if (!data) {
    return (
      <TrackingPageLayout openStatus={openStatus}>
        <p className="py-16 text-center font-medium text-ink">Bestellstatus wird geladen</p>
        <p className="text-center text-sm text-ink-muted">Einen kleinen Moment bitte.</p>
      </TrackingPageLayout>
    );
  }

  const fulfillment = data.fulfillmentType;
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

  const tel = restaurantTelHref(data.restaurantPhone);
  const FulfillmentIcon = fulfillment === "delivery" ? IconDelivery : IconPickup;
  const headline = statusHeadline(data.status, fulfillment);
  const subtext = statusSubtext(data.status, fulfillment);

  return (
    <TrackingPageLayout
      openStatus={openStatus}
      actions={
        <TrackingPageActions
          tel={tel}
          phoneDisplay={data.restaurantPhone}
          className="mt-10 lg:mt-12"
        />
      }
    >
      {toast ? (
        <div
          role="status"
          aria-live="polite"
          className="tracking-toast-enter fixed inset-x-4 top-[calc(env(safe-area-inset-top,0px)+4.5rem)] z-50 mx-auto max-w-md rounded-2xl border border-border-strong bg-surface px-4 py-3 text-center text-sm font-semibold text-ink shadow-menu-card sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 motion-reduce:animate-none"
        >
          {toast}
        </div>
      ) : null}

      <p className="text-xs font-medium tabular-nums text-ink-muted">
        Bestellnummer {data.orderNumber}
      </p>

      {pollError ? (
        <p
          role="status"
          className="mt-4 rounded-xl bg-status-warning-bg px-3 py-2 text-sm text-status-warning-text ring-1 ring-status-warning-border"
        >
          Verbindung kurz unterbrochen. Wir zeigen den letzten bekannten Stand.
        </p>
      ) : null}

      <div className="mt-6 lg:mt-8 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:items-start lg:gap-12 xl:gap-16">
        <div className="min-w-0">
          <section aria-labelledby="tracking-status-heading">
            <p className="text-xs font-semibold uppercase tracking-eyebrow-tight text-ink-muted">
              Live-Status
            </p>

            <div
              aria-live="polite"
              aria-atomic="true"
              className="mt-2 min-w-0"
              key={`${data.status}-${statusVersion}`}
            >
              <h1
                id="tracking-status-heading"
                className="font-serif text-2xl font-medium leading-tight text-ink sm:text-3xl"
              >
                {headline}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-ink-secondary sm:text-base">
                {subtext}
              </p>
            </div>

            {data.status === "cancelled" && data.rejectionReason ? (
              <p className="mt-3 text-sm text-status-danger-text">
                Grund: {data.rejectionReason}
              </p>
            ) : null}

            <div
              className={
                "tracking-hero-icon-enter mt-5 flex gap-3 sm:gap-4 motion-reduce:animate-none " +
                (data.status === "cancelled"
                  ? "text-status-danger-text"
                  : "text-brand-wine")
              }
              key={`icon-${data.status}-${statusVersion}`}
            >
              <div
                className={
                  "flex size-12 shrink-0 items-center justify-center rounded-xl sm:size-14 " +
                  (data.status === "cancelled"
                    ? "bg-status-danger-bg text-status-danger-text"
                    : celebratory
                      ? "bg-brand-wine text-brand-gold-soft ring-2 ring-brand-gold-border/40"
                      : "bg-brand-wine text-brand-gold-soft")
                }
              >
                <TrackingStatusIcon status={data.status} className="size-7 sm:size-8" />
              </div>
              <dl className="flex min-w-0 flex-1 flex-col gap-2 text-sm text-ink-secondary">
                <div className="flex items-center gap-2">
                  <FulfillmentIcon className="size-4 shrink-0 text-brand-wine" aria-hidden />
                  <dt className="sr-only">Art</dt>
                  <dd className="font-medium text-ink">
                    {fulfillment === "delivery" ? "Lieferung" : "Abholung"}
                  </dd>
                </div>
                {requestedLabel ? (
                  <div className="flex items-center gap-2">
                    <IconClock className="size-4 shrink-0 text-brand-wine" aria-hidden />
                    <dt className="sr-only">Zeit</dt>
                    <dd>{requestedLabel}</dd>
                  </div>
                ) : null}
                {data.estimatedMinutes &&
                (data.status === "confirmed" || data.status === "preparing") ? (
                  <div>
                    <dt className="sr-only">Geschätzte Dauer</dt>
                    <dd>
                      <span className="font-medium text-ink">Geschätzt:</span> ca.{" "}
                      {data.estimatedMinutes} Min.
                    </dd>
                  </div>
                ) : null}
              </dl>
            </div>

            {lastCheckedAt ? (
              <p className="mt-3 text-xs text-ink-subtle">
                Zuletzt aktualisiert: {formatLastChecked(lastCheckedAt)}
              </p>
            ) : null}

            {data.status !== "cancelled" ? (
              <div className="mt-6 border-t border-border pt-6">
                <HorizontalMilestoneStepper
                  status={data.status}
                  fulfillment={fulfillment}
                  statusVersion={statusVersion}
                />
              </div>
            ) : null}
          </section>

          <section
            className="mt-10 divide-y divide-border border-t border-border pt-10 lg:mt-12"
            aria-labelledby="tracking-fulfillment-heading"
          >
            <div className="pb-8">
              <h2
                id="tracking-fulfillment-heading"
                className="font-serif text-xl font-medium text-ink"
              >
                {fulfillment === "delivery" ? "Lieferung" : "Abholung"}
              </h2>
              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-muted">Name</dt>
                  <dd className="text-right font-medium text-ink">{data.customerName}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-muted">Telefon</dt>
                  <dd className="text-right font-medium tabular-nums text-ink">
                    {data.customerPhone}
                  </dd>
                </div>
                {deliveryAddress ? (
                  <div className="flex justify-between gap-4">
                    <dt className="shrink-0 text-ink-muted">Adresse</dt>
                    <dd className="max-w-[14rem] text-right font-medium leading-snug text-ink sm:max-w-xs">
                      {deliveryAddress}
                    </dd>
                  </div>
                ) : null}
                {requestedLabel ? (
                  <div className="flex justify-between gap-4">
                    <dt className="text-ink-muted">Zeit</dt>
                    <dd className="text-right font-medium text-ink">{requestedLabel}</dd>
                  </div>
                ) : null}
                {data.customerNotes?.trim() ? (
                  <div className="flex justify-between gap-4">
                    <dt className="shrink-0 text-ink-muted">Deine Notiz</dt>
                    <dd className="max-w-[14rem] text-right text-ink sm:max-w-xs">
                      {data.customerNotes.trim()}
                    </dd>
                  </div>
                ) : null}
              </dl>
            </div>
          </section>
        </div>

        <aside className="mt-10 min-w-0 border-t border-border pt-10 lg:mt-0 lg:border-t-0 lg:pt-0 lg:pl-0">
          <OrderTrackingItemsSummary
            items={data.items}
            subtotalCents={data.subtotalCents}
            deliveryFeeCents={data.deliveryFeeCents}
            totalCents={data.totalCents}
            paymentLabel={data.paymentLabel}
            paymentMethod={data.paymentMethod}
            paymentStatus={data.paymentStatus}
          />
        </aside>
      </div>
    </TrackingPageLayout>
  );
}