import Image from "@/components/AppImage";
import {
  BRAND_LOGO_DIMENSION,
  BRAND_LOGO_SRC,
  brandLogoClipClass,
} from "@/lib/brand-logo";
import { cn } from "@/lib/cn";

/**
 * Brand PNG in /public. `unoptimized` keeps the badge sharp (no flattening in the image pipeline).
 * Parent link should set `aria-label`; this image stays decorative (`alt=""`).
 */
export function BrandMark({
  className,
  priority,
}: {
  className?: string;
  /** Pass true for the hero (LCP). */
  priority?: boolean;
}) {
  return (
    <Image
      src={BRAND_LOGO_SRC}
      alt=""
      width={BRAND_LOGO_DIMENSION}
      height={BRAND_LOGO_DIMENSION}
      unoptimized
      className={cn(brandLogoClipClass, className)}
      priority={priority}
    />
  );
}