import Image from "@/components/AppImage";
import { LuxurySectionEyebrow } from "@/components/public/luxury/LuxurySectionEyebrow";
import { luxuryWrapClass } from "@/components/public/luxury/styles";
import { SIGNATURE_GRID_SPANS, type ShowcaseDish } from "@/lib/public/homepage-showcase";

function isBundledHomeImage(url: string) {
  return url.startsWith("/images/");
}

export function SignatureDishesSection({ dishes }: { dishes: ShowcaseDish[] }) {
  const picks = dishes.slice(0, 5);
  if (picks.length === 0) return null;

  return (
    <section
      id="klassiker"
      className="scroll-mt-header border-b border-luxury-bronze/25 bg-public-dark-surface py-18 text-luxury-cream sm:py-24"
      aria-labelledby="klassiker-title"
    >
      <div className={luxuryWrapClass}>
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
          <div>
            <LuxurySectionEyebrow>Aus unserer Küche</LuxurySectionEyebrow>
            <h2
              id="klassiker-title"
              className="mt-4 max-w-2xl font-luxury-serif text-section leading-[1.04] font-normal tracking-tight"
            >
              Klassiker aus unserer{" "}
              <span className="font-luxury-display text-luxury-gold italic">Küche.</span>
            </h2>
          </div>
          <p className="max-w-md text-right font-luxury-display text-lg italic text-luxury-cream/80 max-lg:text-left sm:text-xl">
            Gerichte, die auch in unserer Galerie zu sehen sind.
          </p>
        </div>
        <div className="mt-10 grid grid-cols-12 gap-3 sm:mt-12 sm:gap-4 lg:mt-14 lg:gap-6">
          {picks.map((dish, index) => {
            const span = SIGNATURE_GRID_SPANS[Math.min(index, SIGNATURE_GRID_SPANS.length - 1)];
            return (
              <article
                key={dish.title}
                className={`relative isolate min-h-[300px] overflow-hidden rounded-[14px] border border-luxury-gold/20 sm:min-h-[380px] ${span}`}
              >
                <Image
                  src={dish.imageUrl}
                  alt={dish.alt}
                  fill
                  className="object-cover transition-transform duration-700 ease-out motion-reduce:transition-none hover:scale-[1.04]"
                  sizes="(min-width: 1024px) 40vw, 100vw"
                  loading={index < 3 ? "eager" : "lazy"}
                  unoptimized={isBundledHomeImage(dish.imageUrl)}
                />
                <div
                  className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,transparent,rgba(24,14,8,0.9))]"
                  aria-hidden
                />
                <div className="absolute inset-x-0 bottom-0 px-5 pb-5 pt-16 sm:px-6 sm:pb-6">
                  <p className="font-luxury-sans text-[0.66rem] tracking-[0.26em] text-luxury-gold uppercase">
                    {dish.category}
                  </p>
                  <h3 className="mt-1 font-luxury-serif text-[clamp(1.6rem,2.2vw,2.2rem)] leading-tight">
                    {dish.title}
                  </h3>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}