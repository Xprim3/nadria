"use client";
import Link from "next/link";
import { createContext, useContext } from "react";
import {
  IconChevronRight,
  IconLivePos,
  IconReservations,
  IconSales,
  IconMenu,
  IconClock,
  IconDelivery,
  IconPromo,
  IconSettings,
} from "./icons";

export const DashboardCounts = createContext<{
  pendingOrders: number;
  pendingReservations: number;
} | null>(null);
const shortcuts = [
  ["Menu", "menu", IconMenu],
  ["Sales", "sales/dashboard", IconSales],
  ["Hours", "hours", IconClock],
  ["Delivery", "delivery", IconDelivery],
  ["Promotions", "promo", IconPromo],
  ["Settings", "settings", IconSettings],
] as const;

export function AdminDashboard() {
  const counts = useContext(DashboardCounts);
  const queues = [
    ["Live POS", "pos", IconLivePos, counts?.pendingOrders, "Pending orders"],
    [
      "Reservations",
      "reservations",
      IconReservations,
      counts?.pendingReservations,
      "Awaiting reply",
    ],
  ] as const;
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="mb-5 text-2xl font-semibold tracking-tight sm:text-3xl">
        Dashboard
      </h1>
      <div className="grid gap-3 sm:grid-cols-2 sm:gap-5">
        {queues.map(([label, path, Icon, count, caption], i) => (
          <Link
            key={path}
            prefetch={false}
            href={"/admin/" + path}
            className={
              "admin-focus-ring rounded-2xl border p-5 transition-shadow hover:shadow-md sm:p-6 " +
              (i
                ? "border-border bg-surface"
                : "border-admin-accent bg-admin-accent text-white")
            }
          >
            <div className="flex items-center gap-3 font-semibold sm:text-lg">
              <Icon className="size-5" />
              {label}
              <IconChevronRight className="ml-auto size-5" />
            </div>
            <div className="mt-4 flex items-center gap-3 sm:mt-8">
              <strong className="text-4xl font-semibold tabular-nums sm:text-5xl">
                {count ?? "—"}
              </strong>
              <span
                className={
                  "text-sm " + (i ? "text-ink-muted" : "text-white/90")
                }
              >
                {caption}
              </span>
            </div>
          </Link>
        ))}
      </div>
      {!counts && (
        <p role="status" className="mt-2 text-sm text-ink-muted">
          Waiting for current counts…
        </p>
      )}
      <h2 className="mb-3 mt-7 text-lg font-semibold">Quick access</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {shortcuts.map(([label, path, Icon]) => (
          <Link
            key={path}
            href={"/admin/" + path}
            prefetch={false}
            className="admin-focus-ring flex min-w-0 flex-col gap-3 rounded-2xl border border-border bg-surface p-4 text-sm font-semibold hover:bg-stone-50 sm:flex-row sm:items-center sm:text-base"
          >
            <span className="grid size-9 place-items-center rounded-xl bg-admin-accent-soft text-admin-accent">
              <Icon className="size-5" />
            </span>
            {label}
            <IconChevronRight className="ml-auto hidden size-4 text-ink-muted lg:block" />
          </Link>
        ))}
      </div>
    </div>
  );
}
