import Image from "@/components/AppImage";
import { LuxurySectionEyebrow } from "@/components/public/luxury/LuxurySectionEyebrow";
import { luxuryWrapClass } from "@/components/public/luxury/styles";
import type { MenuCategoryCard } from "@/lib/public/homepage-showcase";
import Link from "next/link";

function CategoryArrow() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} aria-hidden className="h-4 w-4">
      <path d="M7 17 17 7M9 7h8v8" />
    </svg>
  );
}

export function MenuCategoriesSection({
  categories,
}: {
  categories: (MenuCategoryCard & { href: string })[];
}) {
  const external = (href: string) => /^https?:\/\//i.test(href);

  return (
    <section
      id="kategorien"
      className="scroll-mt-header border-b border-luxury-bronze/25 bg-public-dark-surface py-18 text-luxury-cream sm:py-24"
      aria-labelledby="kategorien-title"
    >
      <div className={luxuryWrapClass}>
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
          <div>
            <LuxurySectionEyebrow>Speisekarte</LuxurySectionEyebrow>
            <h2
              id="kategorien-title"
              className="mt-4 max-w-2xl font-luxury-serif text-section leading-[1.04] font-normal tracking-tight"
            >
              Unsere{" "}
              <span className="font-luxury-display text-luxury-gold italic">Kategorien.</span>
            </h2>
          </div>
          <p className="max-w-md font-luxury-sans text-sm leading-relaxed text-luxury-cream/75 sm:text-base">
            Holzofenpizza, hausgemachte Pasta, Antipasti und Desserts. Die aktuelle Karte gibt es als PDF.
          </p>
        </div>
        <div className="mt-10 grid grid-cols-2 gap-3 sm:mt-12 sm:gap-4 lg:mt-14 lg:grid-cols-3 lg:gap-6">
          {categories.map((cat) => (
            <Link
              key={cat.num}
              href={cat.href}
              className="group relative block aspect-[3/4] overflow-hidden rounded-[14px] border border-luxury-gold/20 sm:aspect-[4/4.6]"
              {...(external(cat.href) ? { target: "_blank", rel: "noreferrer" } : {})}
            >
              <Image
                src={cat.imageSrc}
                alt={cat.imageAlt}
                fill
                className="object-cover transition-transform duration-700 ease-out motion-reduce:transition-none group-hover:scale-105"
                sizes="(min-width: 1024px) 33vw, 50vw"
                loading="lazy"
              />
              <div
                className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(24,14,8,0.15),rgba(24,14,8,0)_40%,rgba(24,14,8,0.85))]"
                aria-hidden
              />
              <span className="absolute top-4 left-5 font-luxury-sans text-[0.72rem] tracking-[0.24em] text-luxury-gold">
                {cat.num}
              </span>
              <span className="absolute bottom-4 left-5 font-luxury-serif text-[clamp(1.5rem,2.6vw,2.6rem)] leading-none">
                {cat.name}
              </span>
              <span className="absolute right-4 bottom-4 flex h-11 w-11 items-center justify-center rounded-full border border-luxury-gold/30 bg-luxury-dark/40 text-luxury-gold transition group-hover:bg-luxury-gold-fill group-hover:text-luxury-dark max-sm:hidden">
                <CategoryArrow />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}