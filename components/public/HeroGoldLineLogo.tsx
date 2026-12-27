import type { CSSProperties } from "react";
import { cn } from "@/lib/cn";

const GOLD_LINES_MASK_SVG = "/images/adria-logo-gold-lines.svg";

/**
 * Traced Adria mark — gold line art via CSS mask (SVG fetched once, not inlined in HTML).
 * Parent controls color with `color` / `.site-header-logo-mark` and optional drop-shadow filters.
 */
export function HeroGoldLineLogo({
  className,
  decorative = true,
}: {
  className?: string;
  /** Set false when the logo is the only label in a link (header uses parent `aria-label`). */
  decorative?: boolean;
}) {
  return (
    <span
      className={cn(
        "hero-gold-line-logo-mask block shrink-0 text-luxury-gold",
        decorative && "pointer-events-none",
        className,
      )}
      style={
        {
          WebkitMaskImage: `url(${GOLD_LINES_MASK_SVG})`,
          maskImage: `url(${GOLD_LINES_MASK_SVG})`,
        } as CSSProperties
      }
      aria-hidden={decorative ? true : undefined}
    />
  );
}