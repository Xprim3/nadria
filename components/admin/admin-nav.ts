import type { ComponentType, SVGProps } from "react";
import {
  IconClock,
  IconGallery,
  IconDelivery,
  IconMenu,
  IconNotice,
  IconOrders,
  IconReservations,
  IconPromo,
  IconReview,
  IconSettings,
  IconSales,
} from "@/components/admin/icons";

export type PendingBadgeKey = "orders" | "reservations";

export type AdminNavItem = {
  href: string;
  label: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  pendingBadge?: PendingBadgeKey;
  /** Open this destination in a new tab instead of navigating the admin shell. */
  openInNewTab?: boolean;
};

export type AdminNavGroup = {
  title: string;
  items: AdminNavItem[];
};

export type AdminNavCollapsible = {
  id: string;
  label: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  matchPrefix: string;
  children: { href: string; label: string }[];
};

export const adminNavCollapsibles: AdminNavCollapsible[] = [
  {
    id: "sales",
    label: "Sales",
    Icon: IconSales,
    matchPrefix: "/admin/sales",
    children: [
      { href: "/admin/sales/orders", label: "Orders History" },
      { href: "/admin/sales/dashboard", label: "Dashboard" },
    ],
  },
];

export const adminNavGroups: AdminNavGroup[] = [
  {
    title: "Operations",
    items: [
      {
        href: "/admin/orders",
        label: "Order POS",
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
    label: "Order POS",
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
  if (pathname === "/admin/pos" || pathname.startsWith("/admin/pos/")) {
    return "Live POS";
  }
  for (const group of adminNavCollapsibles) {
    const child = group.children.find(
      (item) => item.href === pathname || pathname.startsWith(`${item.href}/`),
    );
    if (child) return child.label;
  }
  const flat = adminNavGroups.flatMap((g) => g.items);
  const exact = flat.find(
    (item) => item.href === pathname || pathname.startsWith(`${item.href}/`),
  );
  if (exact) return exact.label;
  if (pathname === "/admin" || pathname === "/admin/") return "Order POS";
  return "Admin";
}

export function isAdminNavActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}