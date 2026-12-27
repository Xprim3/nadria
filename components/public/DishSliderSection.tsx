import Image from "@/components/AppImage";
import { LuxuryPillLink } from "@/components/public/luxury/LuxuryPillLink";
import { LuxurySectionEyebrow } from "@/components/public/luxury/LuxurySectionEyebrow";
import { luxuryWrapClass } from "@/components/public/luxury/styles";
import type { ShowcaseDish } from "@/lib/public/homepage-showcase";

export function DishSliderSection({ dishes }: { dishes: ShowcaseDish[] }) {
  if (dishes.length === 0) return null;

  const loopItems = [...dishes, ...dishes];

  return (
    <section
      id="teller"
      className="scroll-mt-header overflow-hidden border-b border-luxury-bronze/25 bg-public-dark-surface py-18 text-luxury-cream sm:py-24"
      aria-labelledby="teller-title"
    >
      <div className={luxuryWrapClass}>
        <div className="flex flex-col items-center text-center">
          <LuxurySectionEyebrow centered>Aus unserer Küche</LuxurySectionEyebrow>
          <h2
            id="teller-title"
            className="mt-4 font-luxury-serif text-section leading-[1.04] font-normal tracking-tight text-luxury-cream"
          >
            Unsere{" "}
            <span className="font-luxury-display text-luxury-gold italic">Teller.</span>
          </h2>
        </div>
      </div>
      <div className="mt-10 overflow-hidden sm:mt-12 lg:mt-14">
        <div className="mp-slider-row flex w-max items-center justify-center gap-[clamp(28px,6vw,96px)] py-[clamp(20px,3vw,44px)]">
          {loopItems.map((dish, index) => (
            <div
              key={`${dish.title}-${index}`}
              className="relative aspect-square w-[clamp(220px,31vw,450px)] shrink-0 overflow-hidden rounded-full"
            >
              <Image
                src={dish.imageUrl}
                alt=""
                fill
                className="rounded-full object-cover drop-shadow-[0_26px_46px_rgba(0,0,0,0.55)]"
                sizes="(min-width: 1024px) 450px, 31vw"
                loading="lazy"
              />
              <div
                className="pointer-events-none absolute inset-x-[12%] bottom-0 -z-10 h-[14%] bg-[radial-gradient(50%_100%_at_50%_30%,rgba(216,173,112,0.22),transparent_72%)] blur-[10px]"
                aria-hidden
              />
            </div>
          ))}
        </div>
      </div>
      <div className={`${luxuryWrapClass} mt-8 flex justify-center sm:mt-10`}>
        <LuxuryPillLink variant="outline" href="#gallery">
          Zur Galerie
        </LuxuryPillLink>
      </div>
    </section>
  );
}