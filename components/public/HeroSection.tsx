import Image from "@/components/AppImage";
import { IconDelivery } from "@/components/public/luxury/IconDelivery";
import { IconTable } from "@/components/public/luxury/IconTable";
import { LuxuryReserveButton } from "@/components/public/luxury/LuxuryReserveButton";
import {
  luxuryHeroGoldBtnClass,
  luxuryHeroH1Class,
  luxuryHeroItalicClass,
  luxuryHeroLeadClass,
} from "@/components/public/luxury/styles";
import { BRAND_LOGO_SVG_SRC } from "@/lib/brand-logo";
import type { PublicSitePayload } from "@/lib/data/public-site";
import { cn } from "@/lib/cn";
import Link from "next/link";

const HERO_FALLBACK_SRC = "/images/about4.jpeg";
const HERO_FALLBACK_ALT =
  "Gastraum der Pizzeria Adria mit gedeckten Tischen und großen Fenstern";
const DESKTOP_HERO_DISH_SRC = "/images/menu/fish.jpeg";
const DESKTOP_HERO_DISH_ALT =
  "Fischgericht der Pizzeria Adria mit Zitrone, Tomaten und Petersilie";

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
        className="absolute inset-0 z-0 h-full w-full object-cover object-[50%_55%] saturate-90 sepia-[0.12] xl:hidden"
      />
      <Image
        src={DESKTOP_HERO_DISH_SRC}
        alt={DESKTOP_HERO_DISH_ALT}
        fill
        priority
        fetchPriority="high"
        sizes="100vw"
        className="absolute inset-0 z-0 hidden h-full w-full object-cover object-[58%_42%] xl:block"
      />
      <div className="luxury-hero-scrim pointer-events-none absolute inset-0 z-[1]" aria-hidden />

      <div className="relative z-10 flex flex-1 flex-col">
        <div className="flex flex-1 flex-col items-center justify-end px-4 pb-[max(2rem,env(safe-area-inset-bottom,0px))] pt-[calc(var(--site-header-h,5.25rem)+1.75rem)] text-center min-[360px]:px-5 min-[360px]:pb-9 min-[360px]:pt-[calc(var(--site-header-h,5.25rem)+2.25rem)] sm:justify-center sm:px-8 sm:pb-10 sm:pt-[calc(var(--site-header-h,5.25rem)+2.5rem)] lg:items-center lg:justify-center lg:pb-9 xl:flex-row xl:justify-between xl:gap-10 xl:text-left">
          <div className="flex w-full flex-1 items-center justify-center px-2 pb-3 sm:hidden">
            <Image
              src={BRAND_LOGO_SVG_SRC}
              alt="Logo der Pizzeria Adria"
              width={1181}
              height={1181}
              unoptimized
              className="h-[min(11.5rem,46vw,28svh)] w-[min(11.5rem,46vw,28svh)] object-contain drop-shadow-[0_10px_28px_rgba(12,8,5,0.55)]"
            />
          </div>
          <div className="hero-copy-mobile-lift flex w-full min-w-0 max-w-[68.75rem] flex-col items-center text-center xl:max-w-none xl:flex-1 xl:items-start xl:text-left">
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
            <div className="flex w-full max-w-xl flex-wrap items-center justify-center gap-3.5 max-sm:flex-col max-sm:items-stretch xl:justify-start">
              <Link
                href={orderHref}
                {...(orderingEnabled
                  ? {}
                  : { target: "_blank", rel: "external noopener noreferrer" })}
                className={luxuryHeroGoldBtnClass}
              >
                <IconDelivery className="h-[1.0625rem] w-[1.0625rem] shrink-0" />
                Online bestellen
              </Link>
              <LuxuryReserveButton>
                <IconTable className="h-[1.0625rem] w-[1.0625rem] shrink-0" />
                Tisch reservieren
              </LuxuryReserveButton>
            </div>
          </div>
          <div className="hidden shrink-0 items-center justify-center self-stretch xl:flex">
            <Image
              src={BRAND_LOGO_SVG_SRC}
              alt="Logo der Pizzeria Adria"
              width={1181}
              height={1181}
              unoptimized
              className="h-[min(15.75rem,19.5vw,40svh)] w-[min(15.75rem,19.5vw,40svh)] object-contain drop-shadow-[0_10px_28px_rgba(12,8,5,0.55)]"
            />
          </div>
        </div>
      </div>
    </section>
  );
}