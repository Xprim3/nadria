import { DishGalleryCarousel } from "@/components/public/DishGalleryCarousel";
import { LuxuryPillLink } from "@/components/public/luxury/LuxuryPillLink";
import { LuxurySectionEyebrow } from "@/components/public/luxury/LuxurySectionEyebrow";
import { luxuryWrapClass } from "@/components/public/luxury/styles";
import type { ShowcaseDish } from "@/lib/public/homepage-showcase";

export function DishSliderSection({
  dishes,
  unoptimizedImages = false,
}: {
  dishes: ShowcaseDish[];
  unoptimizedImages?: boolean;
}) {
  if (dishes.length === 0) return null;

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
      <div className="mt-10 sm:mt-12 lg:mt-14">
        <DishGalleryCarousel dishes={dishes} unoptimizedImages={unoptimizedImages} />
      </div>
      <div className={`${luxuryWrapClass} mt-8 flex justify-center sm:mt-10`}>
        <LuxuryPillLink variant="outline" href="#gallery">
          Zur Galerie
        </LuxuryPillLink>
      </div>
    </section>
  );
}