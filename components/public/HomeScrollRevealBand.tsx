import { cn } from "@/lib/cn";

/** Same subline as the homepage hero — no new marketing copy. */
export const HOME_SCROLL_REVEAL_COPY =
  "Ein herzlicher Ort für italienisches Essen." as const;

const DEFAULT_IMAGE_SRC = "/images/hero-kitchen-poster.jpg";
const DEFAULT_IMAGE_ALT = "Blick in die Küche der Pizzeria Adria";

export function HomeScrollRevealBand({
  imageSrc = DEFAULT_IMAGE_SRC,
  imageAlt = DEFAULT_IMAGE_ALT,
  overlayText = HOME_SCROLL_REVEAL_COPY,
}: {
  imageSrc?: string;
  imageAlt?: string;
  overlayText?: string | null;
}) {
  const showOverlay = Boolean(overlayText?.trim());

  return (
    <section
      id="home-scroll-band"
      className={cn(
        "relative h-[clamp(480px,60vw,820px)] w-full overflow-hidden",
        "border-b border-luxury-bronze/25",
      )}
      aria-label={showOverlay ? undefined : imageAlt}
      {...(showOverlay ? { "aria-labelledby": "home-scroll-band-copy" } : {})}
    >
      <div
        data-scroll-bg
        className={cn(
          "absolute inset-0 bg-cover bg-center bg-no-repeat",
          "bg-scroll min-[821px]:bg-fixed",
        )}
        style={{ backgroundImage: `url(${imageSrc})` }}
        role="img"
        aria-label={imageAlt}
      />
      <div
        className="pointer-events-none absolute inset-0 bg-luxury-dark/55"
        aria-hidden
      />
      {showOverlay ? (
        <div className="relative flex h-full items-center justify-center px-[max(1.25rem,calc((100vw-100%)/2))] sm:px-8">
          <p
            id="home-scroll-band-copy"
            className="max-w-[min(42rem,92vw)] text-center font-luxury-serif text-[clamp(1.65rem,4.2vw,2.75rem)] leading-[1.2] font-normal tracking-tight text-luxury-cream"
          >
            {overlayText}
          </p>
        </div>
      ) : null}
    </section>
  );
}