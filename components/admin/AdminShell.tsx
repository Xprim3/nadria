"use client";
import { DashboardCounts } from "./AdminDashboard";
import {useRestaurantProfile} from "./RestaurantProfile";

import { ReservationCountContext } from "./reservations/useReservations";
import type { SVGProps } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { signOut } from "@/app/actions/auth";
import {
  adminNavCollapsibles,
  adminNavGroups,
  adminPathTitle,
  isAdminNavActive,
  mobileBottomNavItems,
  type AdminNavItem,
} from "@/components/admin/admin-nav";
import { AdminNavCollapsibleGroup } from "@/components/admin/AdminNavCollapsible";
import { AdminButton } from "@/components/admin/ui/AdminButton";
import { AdminBadge } from "@/components/admin/ui/AdminBadge";
import { IconExternal } from "@/components/admin/icons";
import { useIntervalWhenVisible } from "@/lib/admin/use-interval-when-visible";

type PendingCounts = { pendingOrders: number; pendingReservations: number };

function pendingForItem(
  item: AdminNavItem,
  pendingCounts: PendingCounts,
): number {
  if (item.pendingBadge === "orders") return pendingCounts.pendingOrders;
  if (item.pendingBadge === "reservations") return pendingCounts.pendingReservations;
  return 0;
}

function NavLink({
  item,
  pathname,
  pendingCounts,
  onNavigate,
  compact,
}: {
  item: AdminNavItem;
  pathname: string;
  pendingCounts: PendingCounts;
  onNavigate?: () => void;
  compact?: boolean;
}) {
  const active = isAdminNavActive(pathname, item.href);
  const Icon = item.Icon;
  const badge = pendingForItem(item, pendingCounts);

  return (
    <Link
      href={item.href}
      target={item.openInNewTab ? "_blank" : undefined}
      rel={item.openInNewTab ? "noopener noreferrer" : undefined}
      aria-label={item.openInNewTab ? `${item.label}, opens in a new tab` : undefined}
      onClick={onNavigate}
      className={[
        "group flex items-center gap-3 rounded-control px-3 text-admin-body font-medium transition touch-manipulation admin-focus-ring",
        compact ? "min-h-[44px] py-2" : "min-h-[44px] py-2",
        active
          ? "bg-admin-accent-soft text-admin-accent"
          : "text-ink-muted hover:bg-surface-muted hover:text-ink",
      ].join(" ")}
    >
      <span
        className={[
          "flex h-8 w-8 shrink-0 items-center justify-center rounded-control",
          active ? "bg-admin-accent-soft-strong text-admin-accent" : "text-ink-subtle",
        ].join(" ")}
      >
        <Icon className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1 truncate">{item.label}</span>
      {item.openInNewTab ? (
        <IconExternal className="h-3.5 w-3.5 shrink-0 text-ink-subtle" />
      ) : null}
      {badge > 0 ? (
        <AdminBadge variant="warning" className="ms-auto font-mono tabular-nums">
          {badge}
        </AdminBadge>
      ) : null}
    </Link>
  );
}

function GroupedNav({
  pathname,
  pendingCounts,
  onNavigate,
}: {
  pathname: string;
  pendingCounts: PendingCounts;
  onNavigate?: () => void;
}) {
  return (
    <nav className="flex flex-col gap-5" aria-label="Main">
      {adminNavGroups.map((group) => (
        <div key={group.title}>
          <p className="px-3 pb-1 text-admin-caption font-semibold uppercase tracking-wide text-ink-subtle">
            {group.title}
          </p>
          <div className="flex flex-col gap-0.5">
            {group.items.map((item) => (
              <NavLink
                key={item.href}
                item={item}
                pathname={pathname}
                pendingCounts={pendingCounts}
                onNavigate={onNavigate}
              />
            ))}
            {group.title === "Operations"
              ? adminNavCollapsibles.map((collapsible) => (
                  <AdminNavCollapsibleGroup
                    key={collapsible.id}
                    group={collapsible}
                    pathname={pathname}
                    onNavigate={onNavigate}
                  />
                ))
              : null}
          </div>
        </div>
      ))}
    </nav>
  );
}

function MoreIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} {...props}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 12a.75.75 0 11-1.5 0 .75.75 0 011.5 0zM12.75 12a.75.75 0 11-1.5 0 .75.75 0 011.5 0zM18.75 12a.75.75 0 11-1.5 0 .75.75 0 011.5 0z" />
    </svg>
  );
}

function MobileBottomNav({
  pathname,
  pendingCounts,
  onMore,
}: {
  pathname: string;
  pendingCounts: PendingCounts;
  onMore: () => void;
}) {
  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-30 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      aria-label="Quick navigation"
    >
      <ul className="grid grid-cols-4">
        {mobileBottomNavItems.map((item) => {
          const active = isAdminNavActive(pathname, item.href);
          const Icon = item.Icon;
          const badge = pendingForItem(item, pendingCounts);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                target={item.openInNewTab ? "_blank" : undefined}
                rel={item.openInNewTab ? "noopener noreferrer" : undefined}
                aria-label={item.openInNewTab ? `${item.label}, opens in a new tab` : undefined}
                className={[
                  "relative flex min-h-[56px] flex-col items-center justify-center gap-0.5 px-1 text-admin-caption font-semibold touch-manipulation admin-focus-ring",
                  active ? "text-admin-accent" : "text-ink-muted",
                ].join(" ")}
              >
                <span className="relative">
                  <Icon className="h-6 w-6" />
                  {badge > 0 ? (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-pill bg-status-warning-bg px-1 text-admin-caption font-bold text-status-warning-text admin-tabular ring-1 ring-status-warning-border">
                      {badge > 9 ? "9+" : badge}
                    </span>
                  ) : null}
                </span>
                {item.label}
              </Link>
            </li>
          );
        })}
        <li>
          <button
            type="button"
            onClick={onMore}
            className="flex min-h-[56px] w-full flex-col items-center justify-center gap-0.5 px-1 text-admin-caption font-semibold text-ink-muted touch-manipulation admin-focus-ring"
          >
            <MoreIcon className="h-6 w-6" />
            More
          </button>
        </li>
      </ul>
    </nav>
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const {name}=useRestaurantProfile();
  const pathname = usePathname() ?? "/admin";
  const fullWidthContent =
    pathname === "/admin/reservations" ||
    pathname.startsWith("/admin/reservations/") ||
    pathname.startsWith("/admin/sales/");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [pendingCounts, setPendingCounts] = useState<PendingCounts>({
    pendingOrders: 0,
    pendingReservations: 0,
  });

  const [countsReady, setCountsReady] = useState(false);
  const sectionTitle = adminPathTitle(pathname);
  const pendingAlertTotal =
    pendingCounts.pendingOrders + pendingCounts.pendingReservations;

  const onReservations = pathname === "/admin/reservations";
  const reportReservations = useCallback((pendingReservations: number) => {
    setPendingCounts(old => old.pendingReservations === pendingReservations ? old : {...old, pendingReservations});
  }, []);
  const fetchCounts = useCallback(async () => {
    try {
      const res = await fetch(onReservations ? "/api/admin/pending-counts?ordersOnly=1" : "/api/admin/pending-counts", {
        signal: AbortSignal.timeout(15000),
        cache: "no-store",
      });
      if (!res.ok) throw new Error("Counts unavailable");
      const json = (await res.json()) as PendingCounts;
      setCountsReady(!onReservations);
      setPendingCounts(old => onReservations ? {...old, pendingOrders: json.pendingOrders} : json);
    } catch {
      setCountsReady(false);
    }
  }, [onReservations]);

  useIntervalWhenVisible(fetchCounts, 10_000);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen]);

  return (
    <div className="flex h-dvh max-h-dvh flex-col overflow-hidden bg-background">
      <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border bg-surface/95 px-3 backdrop-blur sm:px-4 lg:px-6">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="relative inline-flex h-11 w-11 items-center justify-center rounded-control text-ink hover:bg-surface-muted lg:hidden touch-manipulation admin-focus-ring"
            aria-label="Open navigation"
          >
            {pendingAlertTotal > 0 ? (
              <span
                className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-status-warning-border ring-2 ring-surface"
                aria-hidden
              />
            ) : null}
            <svg
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.5}
              aria-hidden
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5"
              />
            </svg>
          </button>
          <Link href="/admin" className="min-w-0 lg:hidden">
            <p className="truncate text-admin-body font-semibold text-ink">
              {name}
            </p>
          </Link>
          <div className="hidden min-w-0 lg:block">
            <p className="text-admin-caption font-medium uppercase tracking-wide text-ink-muted">
              {sectionTitle}
            </p>
            <p className="truncate text-admin-body font-semibold text-ink">
              {name} Admin
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <AdminBadge variant="success" className="hidden sm:inline-flex">
            Live
          </AdminBadge>
          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-control border border-border-strong bg-surface px-3 text-admin-body font-medium text-ink sm:min-h-[38px] touch-manipulation admin-focus-ring"
          >
            <IconExternal className="h-4 w-4 opacity-70" />
            <span className="hidden sm:inline">View site</span>
          </Link>
          <form action={signOut} className="hidden lg:block">
            <AdminButton
              variant="secondary"
              type="submit"
              className="min-h-[38px]"
            >
              Log out
            </AdminButton>
          </form>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <aside
          className="hidden w-[248px] shrink-0 flex-col border-r border-border bg-surface-subtle lg:flex"
          aria-label="Main navigation"
        >
          <div className="flex flex-1 flex-col overflow-y-auto p-3">
            <GroupedNav pathname={pathname} pendingCounts={pendingCounts} />
          </div>
          <div className="border-t border-border p-4">
            <p className="text-admin-caption font-medium text-ink-muted">{name}</p>
            <p className="text-admin-body font-semibold text-ink">Admin</p>
            <form action={signOut} className="mt-3">
              <AdminButton variant="secondary" type="submit" className="w-full">
                Log out
              </AdminButton>
            </form>
          </div>
        </aside>

        {drawerOpen ? (
          <button
            type="button"
            className="fixed inset-0 z-40 bg-ink/40 lg:hidden"
            aria-label="Close navigation"
            onClick={() => setDrawerOpen(false)}
          />
        ) : null}
        {drawerOpen ? (
          <aside
            className="fixed left-0 top-0 z-50 flex h-dvh w-[min(20rem,88vw)] flex-col border-r border-border bg-surface-subtle shadow-xl lg:hidden"
            aria-label="Mobile navigation"
          >
            <div className="flex h-14 items-center justify-between border-b border-border px-3">
              <span className="ps-1 text-admin-body font-semibold text-ink">
                Navigation
              </span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-control text-ink-muted hover:bg-surface-muted admin-focus-ring"
                aria-label="Close navigation"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3">
              <GroupedNav
                pathname={pathname}
                pendingCounts={pendingCounts}
                onNavigate={() => setDrawerOpen(false)}
              />
            </div>
            <div className="border-t border-border p-4">
              <form action={signOut}>
                <AdminButton variant="secondary" type="submit" className="w-full">
                  Log out
                </AdminButton>
              </form>
            </div>
          </aside>
        ) : null}

        <main className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto pb-20 md:pb-0">
          <div
            className={
              fullWidthContent
                ? "w-full px-4 py-6 sm:px-5 sm:py-8"
                : "mx-auto w-full max-w-6xl px-4 py-6 sm:px-5 sm:py-8 lg:max-w-7xl"
            }
          >
            <ReservationCountContext.Provider value={reportReservations}>
              <DashboardCounts.Provider value={countsReady ? pendingCounts : null}>
                {children}
              </DashboardCounts.Provider>
            </ReservationCountContext.Provider>
          </div>
        </main>
      </div>

      <MobileBottomNav
        pathname={pathname}
        pendingCounts={pendingCounts}
        onMore={() => setDrawerOpen(true)}
      />
    </div>
  );
}