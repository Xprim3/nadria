import Image from "@/components/AppImage";
import { LuxurySectionEyebrow } from "@/components/public/luxury/LuxurySectionEyebrow";
import { luxuryWrapClass } from "@/components/public/luxury/styles";
import { formatPriceCents } from "@/lib/format";
import type { PublicSitePayload } from "@/lib/data/public-site";

export function FeaturedSection({
  items,
}: {
  items: PublicSitePayload["featuredItems"];
}) {
  if (items.length === 0) return null;
  return (
    <section
      id="featured"
      className="scroll-mt-header border-b border-luxury-bronze/25 bg-public-dark-surface py-18 text-luxury-cream sm:py-24"
      aria-labelledby="featured-title"
    >
      <div className={luxuryWrapClass}>
        <LuxurySectionEyebrow>Unsere Favoriten</LuxurySectionEyebrow>
        <h2
          id="featured-title"
          className="mt-4 font-luxury-serif text-section leading-[1.04] font-normal tracking-tight"
        >
          Ausgewählte Gerichte aus unserer Küche.
        </h2>
        <ul className="mt-10 grid gap-4 sm:mt-12 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
          {items.map((item) => (
            <li
              key={item.id}
              className="overflow-hidden rounded-[14px] border border-luxury-gold/20 bg-[#2c1d13]"
            >
              <div className="relative aspect-[4/3] bg-[#34241a]">
                {item.imageUrl ? (
                  <Image
                    src={item.imageUrl}
                    alt={item.name}
                    fill
                    className="object-cover"
                    sizes="(max-width: 1024px) 100vw, 33vw"
                  />
                ) : (
                  <div
                    className="flex h-full items-center justify-center font-luxury-sans text-sm text-luxury-cream/60"
                    aria-hidden
                  >
                    Foto folgt
                  </div>
                )}
              </div>
              <div className="p-5">
                <p className="font-luxury-sans text-[0.66rem] tracking-[0.26em] text-luxury-gold uppercase">
                  {item.categoryName}
                </p>
                <h3 className="mt-2 font-luxury-serif text-xl leading-tight">{item.name}</h3>
                {item.description ? (
                  <p className="mt-2 line-clamp-3 font-luxury-sans text-sm leading-relaxed text-luxury-cream/75">
                    {item.description}
                  </p>
                ) : null}
                <p className="mt-4 font-luxury-serif text-lg text-luxury-gold">
                  {item.is_available ? (
                    formatPriceCents(item.price_cents)
                  ) : (
                    <span className="text-luxury-cream/60">Aktuell nicht verfügbar</span>
                  )}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}