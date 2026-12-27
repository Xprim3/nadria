import { AboutAmbientSlider } from "@/components/public/AboutAmbientSlider";
import { LuxurySectionEyebrow } from "@/components/public/luxury/LuxurySectionEyebrow";
import { luxuryWrapClass } from "@/components/public/luxury/styles";
import type { PublicSitePayload } from "@/lib/data/public-site";

const STORY_HIGHLIGHTS = [
  {
    title: "Authentische Rezepte",
    line: "Traditionelle italienische Aromen, mit Sorgfalt und hochwertigen Zutaten zubereitet.",
  },
  {
    title: "Familiäre Atmosphäre",
    line: "Ein herzlicher Ort, an dem sich Gäste wie ein Teil der Familie fühlen.",
  },
  {
    title: "Trier-Quint seit 2008",
    line: "Ein Treffpunkt im Viertel für Pizza, Pasta und gemeinsame Momente.",
  },
] as const;

export function StorySection({
  restaurant,
}: {
  restaurant: PublicSitePayload["restaurant"];
}) {
  const storyParagraphs =
    restaurant.story
      ?.split(/\n{2,}/)
      .map((paragraph) => paragraph.trim())
      .filter(Boolean) ?? [];
  const hasStory = storyParagraphs.length > 0;

  return (
    <section
      id="about"
      className="scroll-mt-header border-b border-luxury-bronze/25 bg-public-dark-surface py-18 text-luxury-cream sm:py-24 lg:py-28"
      aria-labelledby="about-title"
    >
      <div className={luxuryWrapClass}>
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16 xl:gap-24">
          <div className="min-w-0">
            <AboutAmbientSlider
              mainImageUrl={restaurant.aboutImageUrl}
              detailImageUrl={restaurant.aboutDetailImageUrl}
            />
          </div>

          <div className="min-w-0">
            <LuxurySectionEyebrow>Unsere Geschichte</LuxurySectionEyebrow>
            <h2
              id="about-title"
              className="mt-4 max-w-2xl font-luxury-serif text-section-story leading-[1.05] font-normal tracking-tight"
            >
              Ein herzlicher Ort für italienisches Essen, gemeinsame Momente und{" "}
              <span className="font-luxury-display text-luxury-gold italic">
                ehrliche Gastfreundschaft.
              </span>
            </h2>
            {hasStory ? (
              storyParagraphs.map((paragraph, index) => (
                <p
                  key={paragraph}
                  className={`${index === 0 ? "mt-6" : "mt-4"} max-w-xl font-luxury-sans text-base leading-relaxed text-luxury-cream/75 sm:text-[1.08rem]`}
                >
                  {paragraph}
                </p>
              ))
            ) : (
              <>
                <p className="mt-6 max-w-xl font-luxury-sans text-base leading-relaxed text-luxury-cream/75 sm:text-[1.08rem]">
                  Von Anfang an war die Vision einfach: authentische italienische Aromen,
                  traditionelle Rezepte und eine einladende Atmosphäre nach Trier-Quint bringen.
                </p>
                <p className="mt-4 max-w-xl font-luxury-sans text-base leading-relaxed text-luxury-cream/75 sm:text-[1.08rem]">
                  Heute ist die Pizzeria Adria weiterhin ein familiengeführtes Restaurant, in dem jedes Gericht
                  Sorgfalt, Handwerk und das Gefühl von Zuhause trägt.
                </p>
              </>
            )}

            <ul className="mt-8 border-t border-luxury-gold/20">
              {STORY_HIGHLIGHTS.map((item) => (
                <li
                  key={item.title}
                  className="grid gap-1 border-b border-luxury-gold/20 py-4 sm:grid-cols-[minmax(160px,0.8fr)_1.2fr] sm:gap-4"
                >
                  <h3 className="font-luxury-sans text-[0.78rem] font-medium tracking-[0.18em] text-luxury-gold uppercase">
                    {item.title}
                  </h3>
                  <p className="font-luxury-sans text-[0.98rem] leading-relaxed text-luxury-cream/75">
                    {item.line}
                  </p>
                </li>
              ))}
            </ul>

            <p className="mt-6 font-hero-script text-[2.4rem] leading-none text-luxury-gold">
              Bashkim Aliu
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}