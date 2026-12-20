import type { ComponentType, SVGProps } from "react";
import {
  IconClock,
  IconDashboard,
  IconGallery,
  IconDelivery,
  IconMenu,
  IconNotice,
  IconOrders,
  IconReservations,
  IconPromo,
  IconReview,
  IconSettings,
} from "@/components/admin/icons";

export type PendingBadgeKey = "orders" | "reservations";

export type AdminNavItem = {
  href: string;
  label: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  pendingBadge?: PendingBadgeKey;
};

export type AdminNavGroup = {
  title: string;
  items: AdminNavItem[];
};

export const adminNavGroups: AdminNavGroup[] = [
  {
    title: "Operations",
    items: [
      { href: "/admin", label: "Dashboard", Icon: IconDashboard },
      {
        href: "/admin/orders",
        label: "Orders",
        Icon: IconOrders,
        pendingBadge: "orders",
      },
      {
        href: "/admin/reservations",
        label: "Reservations",
        Icon: IconReservations,
        pendingBadge: "reservations",
      },
    ],
  },
  {
    title: "Storefront",
    items: [
      { href: "/admin/menu", label: "Menu", Icon: IconMenu },
      { href: "/admin/delivery", label: "Delivery", Icon: IconDelivery },
      { href: "/admin/hours", label: "Hours", Icon: IconClock },
    ],
  },
  {
    title: "Website",
    items: [
      { href: "/admin/notices", label: "Notices", Icon: IconNotice },
      { href: "/admin/reviews", label: "Reviews", Icon: IconReview },
      { href: "/admin/gallery", label: "Gallery", Icon: IconGallery },
      { href: "/admin/promo", label: "Promo", Icon: IconPromo },
    ],
  },
  {
    title: "System",
    items: [{ href: "/admin/settings", label: "Settings", Icon: IconSettings }],
  },
];

export const mobileBottomNavItems: AdminNavItem[] = [
  {
    href: "/admin/orders",
    label: "Orders",
    Icon: IconOrders,
    pendingBadge: "orders",
  },
  {
    href: "/admin/reservations",
    label: "Reservations",
    Icon: IconReservations,
    pendingBadge: "reservations",
  },
  { href: "/admin/menu", label: "Menu", Icon: IconMenu },
];

export function adminPathTitle(pathname: string): string {
  const flat = adminNavGroups.flatMap((g) => g.items);
  const exact = flat.find(
    (item) =>
      item.href === pathname ||
      (item.href !== "/admin" && pathname.startsWith(item.href)),
  );
  if (exact) return exact.label;
  if (pathname === "/admin" || pathname === "/admin/") return "Dashboard";
  if (pathname === "/admin/pos" || pathname.startsWith("/admin/pos/")) {
    return "Live POS";
  }
  return "Admin";
}

export function isAdminNavActive(pathname: string, href: string) {
  if (href === "/admin") return pathname === "/admin" || pathname === "/admin/";
  return pathname === href || pathname.startsWith(`${href}/`);
}