"use client";

import type { ReactNode } from "react";

export type AdminTab = {
  id: string;
  label: string;
  count?: number;
};

export function AdminTabs({
  tabs,
  activeId,
  onChange,
  className,
  scrollable,
  ariaLabel = "Filter",
}: {
  tabs: AdminTab[];
  activeId: string;
  onChange: (id: string) => void;
  className?: string;
  scrollable?: boolean;
  ariaLabel?: string;
}) {
  const listClass = scrollable
    ? "admin-filter-scroll flex items-center gap-2 py-1"
    : "flex flex-wrap gap-2";

  return (
    <div
      className={[listClass, className].filter(Boolean).join(" ")}
      role="tablist"
      aria-label={ariaLabel}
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
              "inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-pill border px-3 text-admin-body font-semibold transition-colors touch-manipulation focus-visible:outline-none focus-visible:border-admin-accent sm:min-h-[38px] sm:px-4",
              active
                ? "border-transparent bg-admin-accent text-surface"
                : "border-border bg-surface text-ink-muted hover:bg-surface-muted",
            ]
              .filter(Boolean)
              .join(" ")}
          >
            <span>{tab.label}</span>
            {tab.count !== undefined ? (
              <span
                className={[
                  "rounded-pill px-2 py-0.5 text-admin-caption font-semibold admin-tabular",
                  active
                    ? "bg-surface/20 text-surface"
                    : "bg-status-neutral-bg text-status-neutral-text",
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
          role="tabpanel"
          className={panel.id === activeId ? "space-y-8" : undefined}
        >
          {panel.id === activeId ? panel.children : null}
        </div>
      ))}
    </>
  );
}