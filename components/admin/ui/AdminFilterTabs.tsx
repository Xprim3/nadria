"use client";

import {
  AdminTabPanels,
  AdminTabs,
  type AdminTab,
} from "@/components/admin/ui/AdminTabs";

export type AdminFilterTab = AdminTab;

export function AdminFilterTabs(props: {
  tabs: AdminFilterTab[];
  activeId: string;
  onChange: (id: string) => void;
  className?: string;
}) {
  return <AdminTabs {...props} ariaLabel="Filter" />;
}

export function AdminFilterTabsAnchor(props: {
  tabs: AdminFilterTab[];
  activeId: string;
  onChange: (id: string) => void;
  className?: string;
}) {
  return <AdminFilterTabs {...props} />;
}

export { AdminTabPanels };
