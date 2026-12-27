import { ADRIA_GOLD_LINE_MARK_INNER } from "@/lib/adria-gold-line-mark-inner";
import { cn } from "@/lib/cn";

/** Traced Adria mark from `adria-logo.svg` — stroke only, luxury gold via `currentColor`. */
export function HeroGoldLineLogo({
  className,
  decorative = true,
  strongStroke = false,
}: {
  className?: string;
  /** Set false when the logo is the only label in a link (header uses parent `aria-label`). */
  decorative?: boolean;
  /** Thicker viewBox strokes for small header sizes (same paths as the hero/footer mark). */
  strongStroke?: boolean;
}) {
  return (
    <div
      className={cn(
        "text-luxury-gold [&_svg]:block [&_svg]:h-full [&_svg]:w-full",
        strongStroke && "hero-gold-line-mark--strong-stroke",
        decorative && "pointer-events-none",
        className,
      )}
      aria-hidden={decorative ? true : undefined}
    >
      <svg
        viewBox="0 0 1181 1181"
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        className="h-full w-full"
        dangerouslySetInnerHTML={{ __html: ADRIA_GOLD_LINE_MARK_INNER }}
      />
    </div>
  );
}