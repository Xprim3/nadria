import { AboutAmbientSlider } from "@/components/public/AboutAmbientSlider";
import { LuxurySectionEyebrow } from "@/components/public/luxury/LuxurySectionEyebrow";
import { luxuryWrapClass } from "@/components/public/luxury/styles";
import { cn } from "@/lib/cn";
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

const BODY_PARAGRAPH_CLASS =
  "max-w-2xl font-luxury-sans text-[1.02rem] leading-[1.85] text-luxury-cream/68 sm:text-[1.08rem] sm:leading-[1.9]";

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
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[0.88fr_1.12fr] lg:gap-16 xl:gap-24">
          <div className="order-2 min-w-0 lg:order-1">
            <AboutAmbientSlider
              mainImageUrl={restaurant.aboutImageUrl}
              detailImageUrl={restaurant.aboutDetailImageUrl}
            />
          </div>

          <div className="order-1 min-w-0 lg:order-2">
            <LuxurySectionEyebrow className="tracking-[0.26em] sm:tracking-[0.28em]">
              Unsere Geschichte
            </LuxurySectionEyebrow>
            <h2
              id="about-title"
              className="mt-5 max-w-2xl font-luxury-serif text-[clamp(2rem,3.8vw,3.35rem)] leading-[1.08] font-normal tracking-tight text-luxury-cream sm:mt-6"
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
                  className={cn(BODY_PARAGRAPH_CLASS, index === 0 ? "mt-8 sm:mt-10" : "mt-7 sm:mt-8")}
                >
                  {paragraph}
                </p>
              ))
            ) : (
              <>
                <p className={cn(BODY_PARAGRAPH_CLASS, "mt-8 sm:mt-10")}>
                  Von Anfang an war die Vision einfach: authentische italienische Aromen,
                  traditionelle Rezepte und eine einladende Atmosphäre nach Trier-Quint bringen.
                </p>
                <p className={cn(BODY_PARAGRAPH_CLASS, "mt-7 sm:mt-8")}>
                  Heute ist die Pizzeria Adria weiterhin ein familiengeführtes Restaurant, in dem jedes
                  Gericht Sorgfalt, Handwerk und das Gefühl von Zuhause trägt.
                </p>
              </>
            )}

            <figure className="mt-10 sm:mt-12">
              <blockquote className="max-w-2xl border-l border-luxury-gold/75 pl-6 sm:pl-8">
                {STORY_HIGHLIGHTS.map((item, index) => (
                  <p
                    key={item.title}
                    className={cn(
                      "font-luxury-serif text-[1.05rem] italic leading-[1.8] text-luxury-cream/84 sm:text-[1.125rem] sm:leading-[1.85]",
                      index > 0 && "mt-5",
                    )}
                  >
                    {item.line}
                  </p>
                ))}
              </blockquote>
              <figcaption className="mt-5 font-luxury-sans text-[0.65rem] font-medium tracking-[0.26em] text-luxury-gold uppercase sm:text-[0.7rem]">
                — Bashkim Aliu
              </figcaption>
            </figure>
          </div>
        </div>
      </div>
    </section>
  );
}