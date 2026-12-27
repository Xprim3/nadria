import { LuxuryPillLink } from "@/components/public/luxury/LuxuryPillLink";
import { LuxuryReservePillButton } from "@/components/public/luxury/LuxuryReservePillButton";
import { LuxurySectionEyebrow } from "@/components/public/luxury/LuxurySectionEyebrow";
import { luxuryWrapClass } from "@/components/public/luxury/styles";

export function VisitPathsSection({ orderingEnabled }: { orderingEnabled: boolean }) {
  const orderHref = orderingEnabled ? "/bestellen" : "https://skanom.com/adriatrier";

  return (
    <section
      id="wege"
      className="scroll-mt-header border-b border-luxury-bronze/25 bg-public-dark-surface py-18 text-luxury-cream sm:py-24"
      aria-labelledby="wege-title"
    >
      <div className={luxuryWrapClass}>
        <div className="flex flex-col items-start">
          <LuxurySectionEyebrow>Ihr Besuch</LuxurySectionEyebrow>
          <h2
            id="wege-title"
            className="mt-4 max-w-2xl font-luxury-serif text-section leading-[1.04] font-normal tracking-tight"
          >
            Reservieren oder{" "}
            <span className="font-luxury-display text-luxury-gold italic">bestellen.</span>
          </h2>
        </div>
        <div className="mt-10 grid gap-4 sm:mt-12 lg:mt-14 lg:grid-cols-2 lg:gap-6">
          <article className="flex flex-col rounded-[20px] border border-luxury-gold/20 bg-[rgba(255,247,235,0.015)] p-7 sm:p-10">
            <p className="font-luxury-sans text-[0.72rem] tracking-[0.26em] text-luxury-gold uppercase">
              Im Restaurant
            </p>
            <h3 className="mt-2 font-luxury-serif text-[clamp(1.9rem,3vw,2.6rem)] leading-tight">
              Tisch{" "}
              <span className="font-luxury-display text-luxury-gold italic">reservieren</span>
            </h3>
            <p className="mt-3 max-w-md font-luxury-sans text-sm leading-relaxed text-luxury-cream/75 sm:text-base">
              Reservieren Sie Ihren Tisch direkt über das Formular auf dieser Seite.
            </p>
            <LuxuryReservePillButton className="mt-8 w-full sm:w-auto" />
          </article>
          <article className="flex flex-col rounded-[20px] border border-luxury-gold/25 bg-[rgba(255,247,235,0.02)] p-7 sm:p-10">
            <p className="font-luxury-sans text-[0.72rem] tracking-[0.26em] text-luxury-gold uppercase">
              Abholung & Lieferung
            </p>
            <h3 className="mt-2 font-luxury-serif text-[clamp(1.9rem,3vw,2.6rem)] leading-tight">
              Online{" "}
              <span className="font-luxury-display text-luxury-gold italic">bestellen</span>
            </h3>
            <p className="mt-3 max-w-md font-luxury-sans text-sm leading-relaxed text-luxury-cream/75 sm:text-base">
              Bestelle frische Pizza, Pasta und mehr direkt online: zur Abholung im Restaurant oder bequem zur Lieferung.
            </p>
            <LuxuryPillLink
              href={orderHref}
              variant="outline"
              className="mt-8 w-full sm:w-auto"
              external={!orderingEnabled}
            >
              Online bestellen
            </LuxuryPillLink>
          </article>
        </div>
      </div>
    </section>
  );
}