import {
  PublicCta,
  PublicSection,
  PublicSectionContainer,
  PublicSectionHeader,
} from "@/components/public/ui";
import type { PublicSitePayload } from "@/lib/data/public-site";
import type { ResolvedGoogleReviewSummary } from "@/lib/public/google-reviews";
import { reviewsGridClassName } from "@/lib/public/google-reviews";

function RatingStars({
  rating,
  className = "",
}: {
  rating: number;
  className?: string;
}) {
  const rounded = Math.min(5, Math.max(0, Math.round(rating * 2) / 2));
  return (
    <div
      className={`flex gap-0.5 text-amber-500 ${className}`}
      aria-hidden
    >
      {Array.from({ length: 5 }).map((_, index) => {
        const filled = rounded >= index + 1;
        const half =
          !filled && rounded >= index + 0.5 && rounded < index + 1;
        return (
          <span
            key={index}
            className={
              filled
                ? "text-amber-500"
                : half
                  ? "text-amber-400/90"
                  : "text-stone-300"
            }
          >
            {filled || half ? "★" : "☆"}
          </span>
        );
      })}
    </div>
  );
}

function GoogleRatingBadge({
  summary,
}: {
  summary: ResolvedGoogleReviewSummary;
}) {
  return (
    <div
      className="rounded-4xl border border-amber-200/80 bg-white/90 p-5 shadow-[0_18px_60px_rgba(68,64,60,0.12)] ring-1 ring-stone-900/3 backdrop-blur-md sm:p-6"
      aria-label={`Google-Bewertung ${summary.ratingLabelDe} von 5, ${summary.reviewCountLabelDe}`}
    >
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-stone-500">
        Google-Bewertung
      </p>
      <div className="mt-3 flex flex-wrap items-end gap-x-3 gap-y-2">
        <p className="font-serif text-4xl leading-none text-stone-950 sm:text-5xl">
          {summary.ratingLabelDe}
        </p>
        <RatingStars rating={summary.rating} className="text-lg sm:pb-1" />
      </div>
      <p className="mt-3 text-sm font-medium text-stone-600">
        {summary.reviewCountLabelDe}
      </p>
    </div>
  );
}

function ReviewCard({
  quote,
  name,
  detail,
}: {
  quote: string;
  name: string;
  detail: string | null;
}) {
  return (
    <article className="rounded-4xl border border-amber-200/80 bg-white/80 p-6 shadow-[0_18px_60px_rgba(68,64,60,0.12)] ring-1 ring-stone-900/3 backdrop-blur-md transition duration-300 hover:-translate-y-1 hover:bg-white sm:p-7">
      <RatingStars rating={5} />
      <blockquote className="mt-5 font-serif text-xl leading-relaxed text-stone-800">
        &ldquo;{quote}&rdquo;
      </blockquote>
      <footer className="mt-7 border-t border-amber-200/80 pt-5">
        <p className="font-semibold text-stone-950">{name}</p>
        {detail ? (
          <p className="mt-1 text-sm text-stone-500">{detail}</p>
        ) : null}
      </footer>
    </article>
  );
}

export function ReviewsSection({
  restaurant,
  reviews,
  googleReviewSummary,
}: {
  restaurant: PublicSitePayload["restaurant"];
  reviews: PublicSitePayload["reviews"];
  googleReviewSummary: ResolvedGoogleReviewSummary;
}) {
  const gridClass = reviewsGridClassName(reviews.length);

  return (
    <PublicSection id="reviews" surface="creamReviews">
      <div
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_18%_18%,rgba(185,28,28,0.11),transparent_32%),radial-gradient(circle_at_84%_64%,rgba(251,191,36,0.16),transparent_34%)]"
        aria-hidden
      />
      <PublicSectionContainer>
        <div className="grid gap-8 lg:grid-cols-[1fr_minmax(16rem,20rem)] lg:items-start">
          <PublicSectionHeader
            align="left"
            eyebrow="Gästebewertungen"
            eyebrowTone="onCreamDark"
            eyebrowTracking="wide"
            title="Was unsere Gäste über uns sagen"
            titleSize="reviews"
            titleTopClass="mt-4"
            titleClassName="max-w-xl"
            description={`Ehrliches italienisches Essen, herzliche Gastfreundschaft und entspannte Abende am Tisch bei ${restaurant.name}.`}
            className="max-w-xl"
          />
          <GoogleRatingBadge summary={googleReviewSummary} />
        </div>

        {reviews.length === 0 ? (
          <div className="mt-12 rounded-4xl border border-dashed border-amber-300/80 bg-white/70 p-8 text-center text-stone-600">
            Noch keine kuratierten Gästestimmen. Bewertungen aus dem Adminbereich
            erscheinen hier, sobald sie aktiv sind.
          </div>
        ) : (
          <div className={`mt-12 ${gridClass}`}>
            {reviews.map((review) => (
              <ReviewCard
                key={review.id}
                quote={review.quote}
                name={review.name}
                detail={review.detail}
              />
            ))}
          </div>
        )}

        <div className="mt-12 flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center">
          <PublicCta
            variant="wine"
            href={googleReviewSummary.listingUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full justify-center sm:w-auto sm:min-w-[14rem]"
          >
            Alle Bewertungen auf Google lesen
          </PublicCta>
          <PublicCta
            variant="cream"
            href={googleReviewSummary.writeReviewUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full justify-center sm:w-auto sm:min-w-[14rem]"
          >
            Auf Google bewerten
          </PublicCta>
        </div>
      </PublicSectionContainer>
    </PublicSection>
  );
}