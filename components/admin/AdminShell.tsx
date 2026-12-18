"use client";

import type { SVGProps } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { signOut } from "@/app/actions/auth";
import {
  adminNavGroups,
  adminPathTitle,
  isAdminNavActive,
  mobileBottomNavItems,
  type AdminNavItem,
} from "@/components/admin/admin-nav";
import { AdminButton } from "@/components/admin/ui/AdminButton";
import { IconExternal } from "@/components/admin/icons";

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
      onClick={onNavigate}
      className={[
        "group flex items-center gap-3 rounded-xl px-3 text-sm font-medium transition touch-manipulation",
        compact ? "min-h-[44px] py-2" : "min-h-[40px] py-2",
        active
          ? "bg-[#fdf2f2] text-[#6e1919]"
          : "text-[#57534e] hover:bg-stone-100 hover:text-[#1c1917]",
      ].join(" ")}
    >
      <span
        className={[
          "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
          active ? "bg-[#f5e6e6] text-[#6e1919]" : "text-stone-500",
        ].join(" ")}
      >
        <Icon className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1 truncate">{item.label}</span>
      {badge > 0 ? (
        <span className="ml-auto shrink-0 rounded-full bg-[#fef3c7] px-2 py-0.5 text-xs font-semibold tabular-nums text-[#78350f]">
          {badge}
        </span>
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
          <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-stone-500">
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
      className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#e7e5e4] bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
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
                className={[
                  "relative flex min-h-[56px] flex-col items-center justify-center gap-0.5 px-1 text-[10px] font-semibold touch-manipulation",
                  active ? "text-[#6e1919]" : "text-[#57534e]",
                ].join(" ")}
              >
                <span className="relative">
                  <Icon className="h-6 w-6" />
                  {badge > 0 ? (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#f59e0b] px-1 text-[10px] font-bold tabular-nums text-white">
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
            className="flex min-h-[56px] w-full flex-col items-center justify-center gap-0.5 px-1 text-[10px] font-semibold text-[#57534e] touch-manipulation"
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
  const pathname = usePathname() ?? "/admin";
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [pendingCounts, setPendingCounts] = useState<PendingCounts>({
    pendingOrders: 0,
    pendingReservations: 0,
  });

  const sectionTitle = adminPathTitle(pathname);
  const pendingAlertTotal =
    pendingCounts.pendingOrders + pendingCounts.pendingReservations;

  useEffect(() => {
    let cancelled = false;
    const fetchCounts = async () => {
      try {
        const res = await fetch("/api/admin/pending-counts", {
          cache: "no-store",
        });
        if (!res.ok || cancelled) return;
        const json = (await res.json()) as PendingCounts;
        if (!cancelled) setPendingCounts(json);
      } catch {
        // ignore
      }
    };
    void fetchCounts();
    const id = window.setInterval(() => void fetchCounts(), 10_000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, []);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen]);

  return (
    <div className="flex h-dvh max-h-dvh flex-col overflow-hidden bg-[#f8f7f5]">
      <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[#e7e5e4] bg-white/95 px-3 backdrop-blur sm:px-4 lg:px-6">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="relative inline-flex h-11 w-11 items-center justify-center rounded-xl text-[#1c1917] hover:bg-stone-100 lg:hidden touch-manipulation"
            aria-label="Open navigation"
          >
            {pendingAlertTotal > 0 ? (
              <span
                className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-amber-400 ring-2 ring-white"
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
          <div className="min-w-0 lg:hidden">
            <p className="truncate text-sm font-semibold text-[#1c1917]">
              Pizzeria Adria
            </p>
          </div>
          <div className="hidden min-w-0 lg:block">
            <p className="text-xs font-medium uppercase tracking-wide text-[#57534e]">
              {sectionTitle}
            </p>
            <p className="truncate text-sm font-semibold text-[#1c1917]">
              Pizzeria Adria Admin
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className="hidden rounded-full bg-[#d1fae5] px-2.5 py-1 text-xs font-semibold text-[#065f46] sm:inline">
            Live
          </span>
          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 text-sm font-medium text-[#1c1917] sm:min-h-[38px] touch-manipulation"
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
          className="hidden w-[248px] shrink-0 flex-col border-r border-[#e7e5e4] bg-[#faf9f7] lg:flex"
          aria-label="Main navigation"
        >
          <div className="flex flex-1 flex-col overflow-y-auto p-3">
            <GroupedNav pathname={pathname} pendingCounts={pendingCounts} />
          </div>
          <div className="border-t border-[#e7e5e4] p-4">
            <p className="text-xs font-medium text-[#57534e]">Pizzeria Adria</p>
            <p className="text-sm font-semibold text-[#1c1917]">Admin</p>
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
            className="fixed inset-0 z-40 bg-stone-900/40 lg:hidden"
            aria-label="Close navigation"
            onClick={() => setDrawerOpen(false)}
          />
        ) : null}
        {drawerOpen ? (
          <aside
            className="fixed left-0 top-0 z-50 flex h-dvh w-[min(20rem,88vw)] flex-col border-r border-[#e7e5e4] bg-[#faf9f7] shadow-xl lg:hidden"
            aria-label="Mobile navigation"
          >
            <div className="flex h-14 items-center justify-between border-b border-[#e7e5e4] px-3">
              <span className="pl-1 text-sm font-semibold text-[#1c1917]">
                Navigation
              </span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-[#57534e] hover:bg-stone-100"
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
            <div className="border-t border-[#e7e5e4] p-4">
              <form action={signOut}>
                <AdminButton variant="secondary" type="submit" className="w-full">
                  Log out
                </AdminButton>
              </form>
            </div>
          </aside>
        ) : null}

        <main className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto pb-20 md:pb-0">
          <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-5 sm:py-8 lg:max-w-7xl">
            {children}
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