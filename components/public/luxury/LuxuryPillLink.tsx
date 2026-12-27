import {
  luxuryBtnGoldClass,
  luxuryBtnOutlineClass,
} from "@/components/public/luxury/styles";
import { cn } from "@/lib/cn";
import Link from "next/link";
import type { ReactNode } from "react";

function ArrowIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} aria-hidden className="h-3.5 w-3.5">
      <path d="M7 17 17 7M9 7h8v8" />
    </svg>
  );
}

export function LuxuryPillLink({
  href,
  children,
  variant = "gold",
  className,
  external,
}: {
  href: string;
  children: ReactNode;
  variant?: "gold" | "outline";
  className?: string;
  external?: boolean;
}) {
  const base = variant === "gold" ? luxuryBtnGoldClass : luxuryBtnOutlineClass;
  const isExternal = external ?? /^https?:\/\//i.test(href);

  return (
    <Link
      href={href}
      className={cn(base, "rounded-full uppercase tracking-[0.12em]", className)}
      {...(isExternal ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      <span>{children}</span>
      <ArrowIcon />
    </Link>
  );
}