"use client";

import { useState, type ReactNode } from "react";
import {
  AdminTabPanels,
  AdminTabs,
} from "@/components/admin/ui/AdminTabs";

const TABS = [
  { id: "items", label: "Items" },
  { id: "categories", label: "Categories" },
  { id: "modifiers", label: "Extras & Modifiers" },
  { id: "pdfs", label: "Menu PDFs" },
] as const;

export type MenuTabId = (typeof TABS)[number]["id"];

export function MenuAdminTabs({
  itemsPanel,
  categoriesPanel,
  modifiersPanel,
  pdfsPanel,
}: {
  itemsPanel: ReactNode;
  categoriesPanel: ReactNode;
  modifiersPanel: ReactNode;
  pdfsPanel: ReactNode;
}) {
  const [active, setActive] = useState<MenuTabId>("items");

  return (
    <div className="space-y-6">
      <AdminTabs
        tabs={TABS.map((t) => ({ id: t.id, label: t.label }))}
        activeId={active}
        onChange={(id) => setActive(id as MenuTabId)}
        scrollable
        ariaLabel="Menu management"
      />
      <AdminTabPanels
        activeId={active}
        panels={[
          { id: "items", children: itemsPanel },
          { id: "categories", children: categoriesPanel },
          { id: "modifiers", children: modifiersPanel },
          { id: "pdfs", children: pdfsPanel },
        ]}
      />
    </div>
  );
}