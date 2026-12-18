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
      className={[
        "-mx-1 flex gap-1 overflow-x-auto overscroll-x-contain px-1 pb-1 scrollbar-none",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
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
              "inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-full px-4 text-sm font-semibold touch-manipulation sm:min-h-[38px]",
              active
                ? "bg-[#6e1919] text-white"
                : "bg-white text-[#57534e] ring-1 ring-[#e7e5e4] hover:bg-stone-50",
            ].join(" ")}
          >
            <span>{tab.label}</span>
            {tab.count !== undefined ? (
              <span
                className={[
                  "rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums",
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