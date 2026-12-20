"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import type { AdminNavCollapsible } from "@/components/admin/admin-nav";
import { isAdminNavActive } from "@/components/admin/admin-nav";
import { IconChevronDown } from "@/components/admin/icons";

export function AdminNavCollapsibleGroup({
  group,
  pathname,
  onNavigate,
}: {
  group: AdminNavCollapsible;
  pathname: string;
  onNavigate?: () => void;
}) {
  const childActive = group.children.some((child) =>
    isAdminNavActive(pathname, child.href),
  );
  const [open, setOpen] = useState(childActive);
  const panelId = useId();
  const Icon = group.Icon;

  useEffect(() => {
    if (!childActive) return;
    const id = window.setTimeout(() => setOpen(true), 0);
    return () => window.clearTimeout(id);
  }, [childActive]);

  return (
    <div className="flex flex-col">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={panelId}
        className={[
          "group flex w-full items-center gap-3 rounded-control px-3 py-2 text-admin-body font-medium transition touch-manipulation admin-focus-ring",
          childActive
            ? "bg-admin-accent-soft text-admin-accent"
            : "text-ink-muted hover:bg-surface-muted hover:text-ink",
        ].join(" ")}
      >
        <span
          className={[
            "flex h-8 w-8 shrink-0 items-center justify-center rounded-control",
            childActive
              ? "bg-admin-accent-soft-strong text-admin-accent"
              : "text-ink-subtle",
          ].join(" ")}
        >
          <Icon className="h-5 w-5" />
        </span>
        <span className="min-w-0 flex-1 truncate text-start">{group.label}</span>
        <IconChevronDown
          className={[
            "h-4 w-4 shrink-0 text-ink-subtle transition-transform duration-200 ease-out",
            open ? "rotate-0" : "-rotate-90",
          ].join(" ")}
          aria-hidden
        />
      </button>
      <div
        id={panelId}
        className={[
          "grid transition-[grid-template-rows] duration-200 ease-out",
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
        ].join(" ")}
      >
        <div className="overflow-hidden">
          <ul className="ms-4 mt-0.5 flex flex-col gap-0.5 border-s border-border ps-2">
            {group.children.map((child) => {
              const active = isAdminNavActive(pathname, child.href);
              return (
                <li key={child.href}>
                  <Link
                    href={child.href}
                    onClick={onNavigate}
                    className={[
                      "flex min-h-[40px] items-center rounded-control px-3 text-admin-body font-medium transition touch-manipulation admin-focus-ring",
                      active
                        ? "bg-admin-accent-soft text-admin-accent"
                        : "text-ink-muted hover:bg-surface-muted hover:text-ink",
                    ].join(" ")}
                  >
                    <span className="truncate">{child.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}