import Image from "@/components/AppImage";
import {
  IconArrowRight,
  IconChevronDown,
} from "@/components/public/luxury/IconArrowRight";
import { LuxuryReserveButton } from "@/components/public/luxury/LuxuryReserveButton";
import {
  luxuryEyebrowClass,
  luxuryHeroGoldBtnClass,
  luxuryHeroH1Class,
  luxuryHeroItalicClass,
  luxuryHeroLeadClass,
} from "@/components/public/luxury/styles";
import type { PublicSitePayload } from "@/lib/data/public-site";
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

export function HeroSection({
  restaurant,
  gallery,
  orderingEnabled = true,
}: {
  restaurant: PublicSitePayload["restaurant"];
  gallery: PublicSitePayload["gallery"];
  orderingEnabled?: boolean;
}) {
  const { src, alt } = pickHeroImageUrl(gallery);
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
        <div className="flex flex-1 flex-col items-center justify-end px-4 pb-8 pt-[calc(var(--site-header-h,5.25rem)+1.75rem)] text-center min-[360px]:px-5 min-[360px]:pb-9 min-[360px]:pt-[calc(var(--site-header-h,5.25rem)+2.25rem)] sm:justify-center sm:px-8 sm:pb-10 sm:pt-[calc(var(--site-header-h,5.25rem)+2.5rem)] lg:items-center lg:justify-center lg:pb-9">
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
                className={luxuryHeroGoldBtnClass}
              >
                Online bestellen
                <IconArrowRight className="h-[1.0625rem] w-[1.0625rem]" />
              </Link>
              <LuxuryReserveButton />
            </div>
          </div>
        </div>

        <div className="flex justify-center pb-[max(1.25rem,env(safe-area-inset-bottom,0px))] pt-2">
          <a
            href="#about"
            aria-label="Nach unten scrollen"
            className="luxury-hero-focus inline-flex min-h-11 min-w-11 items-center justify-center rounded-full text-luxury-gold transition-colors hover:text-luxury-cream"
          >
            <IconChevronDown className="luxury-scroll-arrow-bounce h-6 w-6" />
          </a>
        </div>
      </div>
    </section>
  );
}