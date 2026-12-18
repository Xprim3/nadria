"use client";

import type { ReactNode } from "react";

export type AdminFilterTab = {
  id: string;
  label: string;
  count?: number;
};

export function AdminFilterTabs({
  tabs,
  activeId,
  onChange,
  className,
}: {
  tabs: AdminFilterTab[];
  activeId: string;
  onChange: (id: string) => void;
  className?: string;
}) {
  return (
    <div
      className={["flex flex-wrap gap-2", className].filter(Boolean).join(" ")}
      role="tablist"
      aria-label="Filter"
    >
      {tabs.map((tab) => {
        const active = tab.id === activeId;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            className={[
              "inline-flex min-h-[44px] min-w-[calc(50%-0.25rem)] flex-1 items-center justify-center gap-1.5 rounded-full px-3 text-sm font-semibold touch-manipulation sm:min-h-[38px] sm:min-w-0 sm:flex-none sm:justify-start sm:px-4",
              active
                ? "bg-[#6e1919] text-white"
                : "bg-white text-[#57534e] ring-1 ring-[#e7e5e4] hover:bg-stone-50",
            ].join(" ")}
          >
            <span>{tab.label}</span>
            {tab.count !== undefined ? (
              <span
                className={[
                  "rounded-full px-1.5 py-0.5 text-xs font-semibold tabular-nums sm:px-2",
                  active ? "bg-white/20 text-white" : "bg-stone-100 text-stone-700",
                ].join(" ")}
              >
                {tab.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

export function AdminFilterTabsAnchor({
  tabs,
  activeId,
  onChange,
  className,
}: {
  tabs: AdminFilterTab[];
  activeId: string;
  onChange: (id: string) => void;
  className?: string;
}) {
  return (
    <AdminFilterTabs
      tabs={tabs}
      activeId={activeId}
      onChange={onChange}
      className={className}
    />
  );
}

/** Simple wrapper for menu page tab panels */
export function AdminTabPanels({
  activeId,
  panels,
}: {
  activeId: string;
  panels: { id: string; children: ReactNode }[];
}) {
  return (
    <>
      {panels.map((panel) => (
        <div
          key={panel.id}
          hidden={panel.id !== activeId}
          className={panel.id === activeId ? "space-y-8" : undefined}
        >
          {panel.id === activeId ? panel.children : null}
        </div>
      ))}
    </>
  );
}