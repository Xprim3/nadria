import type { CSSProperties } from "react";
import { cn } from "@/lib/cn";

const GOLD_LINES_MASK_SVG = "/images/adria-logo-gold-lines.svg";
const GOLD_LINES_HEADER_MASK_SVG = "/images/adria-logo-gold-lines-header.svg";

/**
 * Traced Adria mark — gold line art via CSS mask (SVG fetched once, not inlined in HTML).
 * Parent controls color with `color` / `.site-header-logo-mark` and optional drop-shadow filters.
 */
export function HeroGoldLineLogo({
  className,
  decorative = true,
  variant = "default",
}: {
  className?: string;
  /** Set false when the logo is the only label in a link (header uses parent `aria-label`). */
  decorative?: boolean;
  /** Header bar uses thicker strokes (matches prior CSS stroke-width: 11); footer keeps thin lines. */
  variant?: "default" | "header";
}) {
  const maskSvg =
    variant === "header" ? GOLD_LINES_HEADER_MASK_SVG : GOLD_LINES_MASK_SVG;

  return (
    <span
      className={cn(
        "hero-gold-line-logo-mask block shrink-0 text-luxury-gold",
        decorative && "pointer-events-none",
        className,
      )}
      style={
        {
          WebkitMaskImage: `url(${maskSvg})`,
          maskImage: `url(${maskSvg})`,
        } as CSSProperties
      }
      aria-hidden={decorative ? true : undefined}
    />
  );
}