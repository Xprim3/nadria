"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatPriceCentsDe } from "@/lib/format";

type TrackingPayload = {
  orderNumber: string;
  status: string;
  statusLabel: string;
  fulfillmentType: string;
  estimatedMinutes: number | null;
  rejectionReason: string | null;
  paymentLabel: string;
  subtotalCents: number;
  deliveryFeeCents: number;
  totalCents: number;
  restaurantPhone: string | null;
  items: {
    name: string;
    itemNumber: string | null;
    unitPriceCents: number;
    quantity: number;
    note: string | null;
    modifiers: { group: string; option: string; priceCents: number }[];
  }[];
};

export function OrderTrackingView({ token }: { token: string }) {
  const [data, setData] = useState<TrackingPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function poll() {
      try {
        const res = await fetch(`/api/orders/${token}`, { cache: "no-store" });
        if (!res.ok) {
          if (active) setError("Bestellung nicht gefunden.");
          return;
        }
        const json = (await res.json()) as TrackingPayload;
        if (active) {
          setData(json);
          setError(null);
        }
      } catch {
        if (active) setError("Status konnte nicht geladen werden.");
      }
    }
    poll();
    const id = window.setInterval(poll, 8000);
    return () => {
      active = false;
      window.clearInterval(id);
    };
  }, [token]);

  if (error) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <p className="text-red-800">{error}</p>
        <Link href="/" className="mt-4 inline-block text-red-900 underline">
          Zur Startseite
        </Link>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center text-stone-600">
        Bestellstatus wird geladen…
      </div>
    );
  }

  const tel =
    data.restaurantPhone &&
    `tel:${data.restaurantPhone.replace(/[\s()-]/g, "")}`;

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:py-14">
      <Link href="/" className="text-sm font-medium text-red-900 hover:underline">
        Zur Startseite
      </Link>
      <h1 className="mt-2 font-serif text-3xl font-medium text-stone-950">
        Bestellung {data.orderNumber}
      </h1>
      <p className="mt-3 rounded-2xl bg-amber-100 px-4 py-3 text-lg font-semibold text-amber-950">
        {data.statusLabel}
        {data.status === "confirmed" && data.estimatedMinutes
          ? ` · ca. ${data.estimatedMinutes} Min.`
          : null}
      </p>
      {data.status === "cancelled" && data.rejectionReason ? (
        <p className="mt-2 text-sm text-stone-600">Grund: {data.rejectionReason}</p>
      ) : null}

      <section className="mt-8 border-t border-stone-200 pt-6">
        <h2 className="font-serif text-xl text-stone-950">Deine Gerichte</h2>
        <ul className="mt-4 space-y-4 text-sm">
          {data.items.map((item, idx) => (
            <li key={`${item.name}-${idx}`} className="border-b border-stone-100 pb-3">
              <div className="flex justify-between font-medium">
                <span>
                  {item.quantity}× {item.name}
                </span>
                <span>{formatPriceCentsDe(item.unitPriceCents * item.quantity)}</span>
              </div>
              {item.modifiers.map((m) => (
                <p key={m.option} className="text-stone-500">
                  + {m.option}
                  {m.priceCents > 0 ? ` (${formatPriceCentsDe(m.priceCents)})` : ""}
                </p>
              ))}
              {item.note ? <p className="text-stone-500">Notiz: {item.note}</p> : null}
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-1 text-sm">
          <div className="flex justify-between">
            <dt>Zwischensumme</dt>
            <dd>{formatPriceCentsDe(data.subtotalCents)}</dd>
          </div>
          {data.deliveryFeeCents > 0 ? (
            <div className="flex justify-between">
              <dt>Liefergebühr</dt>
              <dd>{formatPriceCentsDe(data.deliveryFeeCents)}</dd>
            </div>
          ) : null}
          <div className="flex justify-between font-semibold">
            <dt>Gesamt</dt>
            <dd>{formatPriceCentsDe(data.totalCents)}</dd>
          </div>
          <div className="flex justify-between text-stone-600">
            <dt>Zahlung</dt>
            <dd>{data.paymentLabel}</dd>
          </div>
        </dl>
      </section>

      {tel ? (
        <p className="mt-8 text-sm text-stone-600">
          Fragen? Ruf uns an:{" "}
          <a href={tel} className="font-semibold text-red-900 underline">
            {data.restaurantPhone}
          </a>
        </p>
      ) : null}
    </div>
  );
}