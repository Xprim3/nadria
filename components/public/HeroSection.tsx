import { HeroGoldLineLogo } from "@/components/public/HeroGoldLineLogo";
import { HeroVideoBackground } from "@/components/public/HeroVideoBackground";
import { LuxuryReserveButton } from "@/components/public/luxury/LuxuryReserveButton";
import { LuxurySectionEyebrow } from "@/components/public/luxury/LuxurySectionEyebrow";
import {
  luxuryHeroGoldBtnClass,
  luxuryHeroOutlineBtnClass,
  luxuryWrapClass,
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

      <div className="relative z-10 flex flex-1 flex-col">
        <HeroGoldLineLogo className="hero-mobile-gold-logo sm:hidden" />

        <div
          className={cn(
            "hero-copy flex min-h-0 flex-1 flex-col items-center justify-between px-5 pb-[max(1.6rem,env(safe-area-inset-bottom,0px))] text-center max-sm:justify-start",
            "lg:justify-center lg:px-0 lg:pb-14 lg:pt-[calc(var(--site-header-h,5.25rem)+2rem)] lg:text-left",
            "xl:pb-8 xl:pt-[calc(var(--site-header-h,6.5rem)+3.35rem)]",
          )}
        >
          <div
            className={cn(
              luxuryWrapClass,
              "flex min-h-0 w-full flex-1 flex-col max-lg:contents lg:grid lg:grid-cols-2 lg:items-center lg:gap-10 xl:gap-16",
            )}
          >
            <div className="hero-copy-spacer max-lg:min-h-[11.25rem] lg:hidden" aria-hidden />

            <div className="flex w-full max-w-[36rem] flex-col items-center lg:max-w-none lg:items-start xl:max-w-[44rem]">
              <LuxurySectionEyebrow className="max-sm:justify-center max-sm:after:block">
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
                <LuxuryReserveButton
                  className={`${luxuryHeroOutlineBtnClass} xl:min-w-[12.3rem] xl:px-8`}
                >
                  Tisch reservieren
                </LuxuryReserveButton>
              </div>
            </div>

            <div className="hidden min-w-0 items-center justify-end lg:flex">
              <HeroGoldLineLogo className="hero-desktop-gold-logo w-full max-w-[min(20rem,34vw)] xl:max-w-[min(24rem,32vw)] 2xl:max-w-[26rem]" />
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