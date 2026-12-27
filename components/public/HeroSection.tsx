import Image from "@/components/AppImage";
import { LuxuryReserveButton } from "@/components/public/luxury/LuxuryReserveButton";
import {
  luxuryHeroGoldBtnClass,
  luxuryHeroOutlineBtnClass,
} from "@/components/public/luxury/styles";
import type { PublicSitePayload } from "@/lib/data/public-site";
import Link from "next/link";

const HERO_INTERIOR_SRC = "/images/hero-interior-3d-logo.jpg";
const HERO_INTERIOR_ALT =
  "Gastraum der Pizzeria Adria mit gedeckten Tischen und dem Adria Logo";

export function HeroSection({
  restaurant,
  orderingEnabled = true,
}: {
  restaurant: PublicSitePayload["restaurant"];
  gallery: PublicSitePayload["gallery"];
  orderingEnabled?: boolean;
}) {
  const orderHref = orderingEnabled ? "/bestellen" : "https://skanom.com/adriatrier";

  return (
    <section
      id="hero"
      className="relative isolate flex flex-col overflow-hidden bg-luxury-dark text-luxury-cream max-sm:h-svh max-sm:max-h-svh max-sm:min-h-svh min-h-[max(680px,100svh)]"
      aria-labelledby="hero-title"
    >
      <div className="hero-interior-frame z-0">
        <Image
          src={HERO_INTERIOR_SRC}
          alt={HERO_INTERIOR_ALT}
          fill
          priority
          fetchPriority="high"
          sizes="100vw"
          className="hero-interior-bg object-cover"
        />
      </div>
      <div className="luxury-hero-scrim pointer-events-none absolute inset-0 z-[1]" aria-hidden />

      <div className="relative z-10 flex flex-1 flex-col">
        <div className="hero-copy flex min-h-0 flex-1 flex-col items-center justify-between px-5 pb-[max(1.6rem,env(safe-area-inset-bottom,0px))] text-center max-sm:justify-start lg:items-start lg:justify-center lg:px-10 lg:pb-14 lg:pt-[calc(var(--site-header-h,5.25rem)+2rem)] lg:text-left xl:px-12 xl:pb-8 xl:pt-[calc(var(--site-header-h,6.5rem)+3.35rem)] xl:-translate-y-2">
          <div className="hero-copy-spacer max-lg:min-h-[11.25rem] lg:hidden" aria-hidden />
          <div className="flex w-full max-w-[36rem] flex-col items-center lg:items-start xl:max-w-[44rem]">
            <p className="font-luxury-sans text-[0.6875rem] font-medium uppercase tracking-[0.28em] text-luxury-cream/90 sm:text-xs">
              Ristorante Pizzeria
            </p>
            <h1
              id="hero-title"
              className="mt-3 font-luxury-serif text-[clamp(2.6rem,11vw,3.35rem)] font-normal leading-[0.95] tracking-[-0.02em] text-luxury-cream lg:mt-4 lg:text-[clamp(3.25rem,5.4vw,4.5rem)] xl:text-[4.6rem]"
            >
              <span className="sr-only">{restaurant.name}. </span>
              Traditionelle
              <span className="hero-headline-italic mt-1 block font-luxury-display text-[1.05em] italic leading-[0.95] tracking-[-0.02em] text-luxury-gold max-lg:whitespace-nowrap">
                italienische Küche.
              </span>
            </h1>
            <p className="mt-4 max-w-[22rem] font-luxury-sans text-[0.9375rem] leading-relaxed text-luxury-cream/90 sm:text-base xl:mt-5 xl:max-w-none xl:text-lg">
              Ein herzlicher Ort für italienisches Essen.
            </p>
            <div className="mt-7 hidden w-auto flex-row items-center gap-3.5 lg:mt-8 lg:flex xl:mt-5">
              <Link
                href={orderHref}
                {...(orderingEnabled
                  ? {}
                  : { target: "_blank", rel: "external noopener noreferrer" })}
                className={`${luxuryHeroGoldBtnClass} xl:min-w-[12.3rem] xl:px-8`}
              >
                Online bestellen
              </Link>
              <LuxuryReserveButton className={`${luxuryHeroOutlineBtnClass} xl:min-w-[12.3rem] xl:px-8`}>
                Tisch reservieren
              </LuxuryReserveButton>
            </div>
          </div>
          <div className="hero-copy-actions mt-8 flex w-full max-w-[28rem] flex-col items-stretch gap-3 lg:hidden">
            <Link
              href={orderHref}
              {...(orderingEnabled
                ? {}
                : { target: "_blank", rel: "external noopener noreferrer" })}
              className={luxuryHeroGoldBtnClass}
            >
              Online bestellen
            </Link>
            <LuxuryReserveButton className={luxuryHeroOutlineBtnClass}>
              Tisch reservieren
            </LuxuryReserveButton>
          </div>
        </div>
      </div>
    </section>
  );
}
