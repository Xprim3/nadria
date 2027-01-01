"use client";

import { useState, type ReactNode } from "react";
import { AdminFilterTabs, AdminTabPanels } from "@/components/admin/ui";

const TABS = [
  { id: "items", label: "Items" },
  { id: "categories", label: "Categories" },
  { id: "modifiers", label: "Extras" },
  { id: "pdfs", label: "PDFs" },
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
    <div className="space-y-4">
      <AdminFilterTabs
        className="max-sm:justify-between max-sm:gap-1 max-sm:[&_button]:min-h-11 max-sm:[&_button]:flex-1 max-sm:[&_button]:px-2 max-sm:[&_button]:text-xs"
        tabs={TABS.map((t) => ({ id: t.id, label: t.label }))}
        activeId={active}
        onChange={(id) => setActive(id as MenuTabId)}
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
