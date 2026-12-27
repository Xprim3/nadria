import { HeroGoldLineLogo } from "@/components/public/HeroGoldLineLogo";
import { HeroVideoBackground } from "@/components/public/HeroVideoBackground";
import { LuxuryReserveButton } from "@/components/public/luxury/LuxuryReserveButton";
import { LuxurySectionEyebrow } from "@/components/public/luxury/LuxurySectionEyebrow";
import {
  luxuryHeroGoldBtnClass,
  luxuryHeroOutlineBtnClass,
} from "@/components/public/luxury/styles";
import { cn } from "@/lib/cn";
import type { PublicSitePayload } from "@/lib/data/public-site";
import Link from "next/link";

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
      className="relative isolate flex min-h-[max(680px,100svh)] flex-col overflow-hidden bg-public-dark-surface text-luxury-cream max-sm:min-h-svh max-sm:max-h-svh max-sm:h-svh"
      aria-labelledby="hero-title"
    >
      <HeroVideoBackground />
      <div className="luxury-hero-scrim pointer-events-none absolute inset-0 z-[1]" aria-hidden />

      <div
        className="hero-desktop-gold-logo-slot pointer-events-none absolute inset-0 z-[2] hidden lg:block"
        aria-hidden
      >
        <HeroGoldLineLogo className="hero-desktop-gold-logo" />
      </div>

      <div className="relative z-10 flex flex-1 flex-col">
        <HeroGoldLineLogo className="hero-mobile-gold-logo sm:hidden" />

        <div
          className={cn(
            "hero-copy flex min-h-0 flex-1 flex-col items-center justify-center px-5 pb-[max(1.6rem,env(safe-area-inset-bottom,0px))] text-center max-sm:justify-start",
            "sm:px-6 lg:pb-14 lg:pt-[calc(var(--site-header-h,6.5rem)+2rem)] xl:pb-8",
          )}
        >
          <div className="hero-copy-spacer max-lg:min-h-[11.25rem] lg:hidden" aria-hidden />

          <div className="mx-auto flex w-full max-w-[36rem] flex-col items-center sm:max-w-xl lg:max-w-2xl xl:max-w-[44rem]">
            <LuxurySectionEyebrow className="justify-center after:block">
              Ristorante Pizzeria
            </LuxurySectionEyebrow>
            <h1
              id="hero-title"
              className="mt-4 font-luxury-serif text-[clamp(2.6rem,11vw,3.35rem)] font-normal leading-[0.95] tracking-[-0.02em] text-luxury-cream lg:mt-5 lg:text-[clamp(3.25rem,5.4vw,4.5rem)] xl:text-[4.6rem]"
            >
              <span className="sr-only">{restaurant.name}. </span>
              Traditionelle
              <span className="hero-headline-italic mt-1 block font-luxury-display text-[1.05em] italic leading-[0.95] tracking-[-0.02em] text-luxury-gold max-lg:whitespace-nowrap">
                italienische Küche.
              </span>
            </h1>
            <p className="mt-4 max-w-[22rem] font-luxury-sans text-[0.9375rem] leading-relaxed text-luxury-cream/90 sm:max-w-md sm:text-base xl:mt-5 xl:max-w-lg xl:text-lg">
              Ein herzlicher Ort für italienisches Essen.
            </p>
            <div
              className={cn(
                "hero-copy-actions mt-7 flex w-full max-w-[28rem] flex-col items-stretch justify-center gap-3 sm:max-w-none sm:flex-row sm:flex-wrap sm:items-center",
                "lg:mt-8 xl:mt-5",
              )}
            >
              <Link
                href={orderHref}
                {...(orderingEnabled
                  ? {}
                  : { target: "_blank", rel: "external noopener noreferrer" })}
                className={cn(luxuryHeroGoldBtnClass, "sm:w-auto lg:min-w-[12.3rem] lg:px-8")}
              >
                Online bestellen
              </Link>
              <LuxuryReserveButton
                className={cn(luxuryHeroOutlineBtnClass, "sm:w-auto lg:min-w-[12.3rem] lg:px-8")}
              >
                Tisch reservieren
              </LuxuryReserveButton>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}