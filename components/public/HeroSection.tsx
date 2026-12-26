import Image from "@/components/AppImage";
import {
  IconArrowRight,
  IconChevronDown,
} from "@/components/public/luxury/IconArrowRight";
import { LuxuryReserveButton } from "@/components/public/luxury/LuxuryReserveButton";
import {
  luxuryBtnGoldClass,
  luxuryEyebrowClass,
  luxuryHeroH1Class,
  luxuryHeroItalicClass,
  luxuryHeroLeadClass,
  luxuryWrapClass,
} from "@/components/public/luxury/styles";
import type { HoursRow, PublicSitePayload } from "@/lib/data/public-site";
import { formatHeroOpeningHoursSummary } from "@/lib/public/opening-hours-summary";
import { cn } from "@/lib/cn";
import Link from "next/link";

const HERO_FALLBACK_SRC = "/images/about4.jpeg";
const HERO_FALLBACK_ALT =
  "Gastraum der Pizzeria Adria mit gedeckten Tischen und großen Fenstern";

function pickHeroImageUrl(
  gallery: PublicSitePayload["gallery"],
): { src: string; alt: string } {
  const heroSlide = gallery.find(
    (g) => g.imageUrl && g.storage_path.startsWith("hero/"),
  );
  if (heroSlide?.imageUrl) {
    return {
      src: heroSlide.imageUrl,
      alt: (heroSlide.caption && heroSlide.caption.trim()) || HERO_FALLBACK_ALT,
    };
  }
  return { src: HERO_FALLBACK_SRC, alt: HERO_FALLBACK_ALT };
}

function formatAddress(restaurant: PublicSitePayload["restaurant"]) {
  const line = restaurant.address_line?.trim();
  const postal = restaurant.postal_code?.trim();
  const city = restaurant.city?.trim();
  if (line && postal && city) return `${line}, ${postal} ${city}`;
  if (line && city) return `${line}, ${city}`;
  return "Koblenzer Str. 1F, 54293 Trier";
}

export function HeroSection({
  restaurant,
  gallery,
  hours,
  orderingEnabled = true,
}: {
  restaurant: PublicSitePayload["restaurant"];
  gallery: PublicSitePayload["gallery"];
  hours: HoursRow[];
  orderingEnabled?: boolean;
}) {
  const { src, alt } = pickHeroImageUrl(gallery);
  const hoursSummary = formatHeroOpeningHoursSummary(hours);
  const address = formatAddress(restaurant);
  const orderHref = orderingEnabled ? "/bestellen" : "https://skanom.com/adriatrier";

  return (
    <section
      id="hero"
      className="relative isolate flex min-h-[max(680px,100svh)] flex-col overflow-hidden bg-luxury-dark text-luxury-cream"
      aria-labelledby="hero-title"
    >
      <Image
        src={src}
        alt={alt}
        fill
        priority
        fetchPriority="high"
        sizes="100vw"
        className="absolute inset-0 z-0 h-full w-full object-cover object-[50%_55%] saturate-90 sepia-[0.12]"
      />
      <div className="luxury-hero-scrim pointer-events-none absolute inset-0 z-[1]" aria-hidden />

      <div className="relative z-10 flex flex-1 flex-col">
        <div className="flex flex-1 flex-col items-center justify-center px-4 pb-8 pt-[calc(var(--site-header-h,5.25rem)+1.75rem)] text-center min-[360px]:px-5 min-[360px]:pb-9 min-[360px]:pt-[calc(var(--site-header-h,5.25rem)+2.25rem)] sm:px-8 sm:pb-10 sm:pt-[calc(var(--site-header-h,5.25rem)+2.5rem)] lg:items-center lg:justify-center lg:pb-9">
          <div className="flex w-full min-w-0 max-w-[68.75rem] flex-col items-center max-sm:items-start max-sm:text-left">
            <p className={cn(luxuryEyebrowClass, "mb-5 sm:mb-7")}>
              Pizzeria Adria, Trier-Quint seit 2008
            </p>
            <h1 id="hero-title" className={luxuryHeroH1Class}>
              <span className="sr-only">{restaurant.name}. </span>
              Traditionelle
              <span className={luxuryHeroItalicClass}>italienische</span>
              Küche
            </h1>
            <p className={cn(luxuryHeroLeadClass, "mt-6 mb-8 sm:mt-8 sm:mb-8 max-sm:max-w-[21.25rem]")}>
              Ein herzlicher Ort für italienisches Essen, gemeinsame Momente und ehrliche
              Gastfreundschaft.
            </p>
            <div className="flex w-full max-w-xl flex-wrap items-center justify-center gap-3.5 max-sm:flex-col max-sm:items-stretch">
              <Link
                href={orderHref}
                {...(orderingEnabled
                  ? {}
                  : { target: "_blank", rel: "external noopener noreferrer" })}
                className={cn(
                  luxuryBtnGoldClass,
                  "min-h-[3rem] px-5 text-[0.8125rem] min-[360px]:min-h-[3.375rem] min-[360px]:px-7 max-sm:w-full",
                )}
              >
                Online bestellen
                <IconArrowRight className="h-[1.0625rem] w-[1.0625rem]" />
              </Link>
              <LuxuryReserveButton className="min-h-[3.375rem] px-7 max-sm:w-full" />
            </div>
          </div>
        </div>

        <div className="border-t border-luxury-cream/24 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))]">
          <div
            className={cn(
              luxuryWrapClass,
              "flex min-h-[4.75rem] flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3 font-luxury-sans text-[0.75rem] tracking-[0.04em] min-[360px]:text-[0.8125rem]",
              "max-sm:grid max-sm:min-h-0 max-sm:grid-cols-[1fr_auto] max-sm:gap-y-1",
            )}
          >
            <a
              href="#contact"
              className="luxury-hero-focus inline-flex min-h-11 items-center hover:text-luxury-gold max-sm:col-start-1 max-sm:row-start-1"
            >
              {address}
            </a>
            {hoursSummary ? (
              <a
                href="#contact"
                className="luxury-hero-focus inline-flex min-h-11 items-center hover:text-luxury-gold max-sm:col-span-2 max-sm:row-start-2 max-sm:text-xs"
              >
                {hoursSummary}
              </a>
            ) : null}
            <a
              href="#about"
              className="luxury-hero-focus inline-flex min-h-11 items-center gap-3 uppercase tracking-[0.16em] text-[0.6875rem] hover:text-luxury-gold max-sm:col-start-2 max-sm:row-start-1 max-sm:min-w-8 max-sm:justify-end max-sm:gap-0 max-sm:[&_span]:sr-only"
              aria-label="Mehr entdecken"
            >
              <span>Mehr entdecken</span>
              <IconChevronDown className="h-4 w-4 text-luxury-gold" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}