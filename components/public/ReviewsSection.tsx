import {
  PublicCta,
  PublicEyebrow,
  PublicSection,
  PublicSectionContainer,
  PublicSectionTitle,
} from "@/components/public/ui";
import type { PublicSitePayload } from "@/lib/data/public-site";
import type { ResolvedGoogleReviewSummary } from "@/lib/public/google-reviews";
import {
  formatGoogleReviewBasisLabelDe,
  formatGuestbookSharedCountLine,
  formatReviewPanelFooterLine,
  reviewsGridClassName,
} from "@/lib/public/google-reviews";
import type { SVGProps } from "react";

type ReviewRow = PublicSitePayload["reviews"][number];

function GoogleMark({ className = "" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      aria-hidden
      focusable="false"
    >
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

function IconExternal(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" {...props}>
      <path
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M7 17L17 7M17 7H9M17 7v8"
      />
    </svg>
  );
}

function IconPen(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" {...props}>
      <path
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z"
      />
    </svg>
  );
}

function IconPin(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" {...props}>
      <path
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 21s6-5.33 6-10a6 6 0 1 0-12 0c0 4.67 6 10 6 10Z"
      />
      <circle cx="12" cy="11" r="2.25" strokeWidth="1.75" />
    </svg>
  );
}

function IconClock(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" {...props}>
      <circle cx="12" cy="12" r="8.25" strokeWidth="1.75" />
      <path
        strokeWidth="1.75"
        strokeLinecap="round"
        d="M12 8v4.25l2.5 1.5"
      />
    </svg>
  );
}

function IconCheck(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" {...props}>
      <path
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="m5 12.5 4 4L19 7"
      />
    </svg>
  );
}

function IconUsers(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" {...props}>
      <path
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M16 19v-1a3 3 0 0 0-3-3H6a3 3 0 0 0-3 3v1M9 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm10 9v-1a3 3 0 0 0-2.25-2.9M14 3.5a3.25 3.25 0 0 1 0 6.3"
      />
    </svg>
  );
}

function IconShield(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" {...props}>
      <path
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 3 5 6v6c0 4.5 3 7.8 7 9 4-1.2 7-4.5 7-9V6l-7-3Z"
      />
    </svg>
  );
}

function IconSpark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" {...props}>
      <path
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 3v3m0 12v3M3 12h3m12 0h3M6 6l2 2m8 8 2 2m0-12-2 2m-8 8-2 2"
      />
    </svg>
  );
}

function RatingStars({
  rating,
  className = "",
}: {
  rating: number;
  className?: string;
}) {
  const rounded = Math.min(5, Math.max(0, Math.round(rating * 2) / 2));
  return (
    <div className={`flex gap-0.5 ${className}`} aria-hidden>
      {Array.from({ length: 5 }).map((_, index) => {
        const filled = rounded >= index + 1;
        const half =
          !filled && rounded >= index + 0.5 && rounded < index + 1;
        return (
          <span
            key={index}
            className={
              filled
                ? "text-amber-600"
                : half
                  ? "text-amber-500/80"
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

function LeftTrustStrip({ locationLabel }: { locationLabel: string }) {
  return (
    <ul className="mt-8 flex flex-col gap-3 border-y border-stone-300/70 py-5 text-sm text-stone-600 sm:flex-row sm:flex-wrap sm:gap-x-6">
      <li className="flex items-center gap-2">
        <IconPin className="h-4 w-4 shrink-0 text-brand-wine" aria-hidden />
        <span>{locationLabel}</span>
      </li>
      <li className="flex items-center gap-2">
        <IconClock className="h-4 w-4 shrink-0 text-brand-wine" aria-hidden />
        <span>Seit 2008</span>
      </li>
      <li className="flex items-center gap-2">
        <IconCheck className="h-4 w-4 shrink-0 text-brand-wine" aria-hidden />
        <span>Echte Google-Bewertungen</span>
      </li>
    </ul>
  );
}

function PanelFeaturedQuote({ review }: { review: ReviewRow }) {
  return (
    <div className="space-y-4">
      <RatingStars rating={5} className="text-base" />
      <blockquote className="font-serif text-lg italic leading-relaxed text-stone-700">
        &ldquo;{review.quote}&rdquo;
      </blockquote>
      <p className="text-sm font-semibold text-stone-950">
        {review.name}
        {review.detail ? (
          <span className="font-normal text-stone-500"> · {review.detail}</span>
        ) : null}
      </p>
    </div>
  );
}

function PanelGuestbookInvite({
  restaurantName,
  reviewCount,
  footerLine,
}: {
  restaurantName: string;
  reviewCount: number;
  footerLine: string;
}) {
  const highlights = [
    {
      Icon: IconUsers,
      text: "Echte Stimmen aus Trier-Quint",
    },
    {
      Icon: IconShield,
      text: "Direkt über Google verifiziert",
    },
    {
      Icon: IconSpark,
      text: "Ihre Erfahrung in 1 Minute teilen",
    },
  ] as const;

  return (
    <div className="space-y-5">
      <p className="font-serif text-lg italic leading-relaxed text-stone-700">
        &ldquo;{formatGuestbookSharedCountLine(reviewCount, restaurantName)}&rdquo;
      </p>
      <ul className="divide-y divide-stone-200/90 border-y border-stone-200/90">
        {highlights.map(({ Icon, text }) => (
          <li
            key={text}
            className="flex items-center gap-3 py-3 text-sm text-stone-600"
          >
            <Icon className="h-4 w-4 shrink-0 text-brand-wine" aria-hidden />
            <span>{text}</span>
          </li>
        ))}
      </ul>
      <p className="text-xs tracking-wide text-stone-500">{footerLine}</p>
    </div>
  );
}

function GoogleReviewsShowcasePanel({
  summary,
  restaurant,
  featuredReview,
}: {
  summary: ResolvedGoogleReviewSummary;
  restaurant: PublicSitePayload["restaurant"];
  featuredReview: ReviewRow | null;
}) {
  const footerLine = formatReviewPanelFooterLine(restaurant);
  const basisLabel = formatGoogleReviewBasisLabelDe(summary.reviewCount);

  return (
    <div
      className="relative w-full min-w-0 overflow-hidden rounded-sm border border-amber-200/75 bg-[#fffdf9] px-6 py-7 shadow-[0_22px_70px_rgba(68,64,60,0.11)] ring-1 ring-stone-900/5 sm:px-8 sm:py-9"
      aria-label={`Google Bewertungen ${summary.ratingLabelDe} von 5, ${basisLabel}`}
    >
      <span
        className="pointer-events-none absolute right-4 top-20 font-serif text-[6.5rem] leading-none text-brand-wine/15 select-none sm:right-8 sm:text-[7.5rem]"
        aria-hidden
      >
        &bdquo;
      </span>

      <div className="relative flex flex-wrap items-center justify-between gap-3 border-b border-stone-200/90 pb-5">
        <div className="flex items-center gap-3">
          <GoogleMark className="h-7 w-7 shrink-0" />
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-stone-600">
            Google Bewertungen
          </p>
        </div>
        <p className="flex items-center gap-1.5 text-xs font-medium text-stone-500">
          <IconCheck className="h-3.5 w-3.5 text-brand-wine" aria-hidden />
          Verifiziert auf Google
        </p>
      </div>

      <div className="relative mt-6">
        <div className="flex flex-wrap items-end gap-x-3 gap-y-2">
          <p className="font-serif text-6xl leading-none text-stone-950 sm:text-7xl">
            {summary.ratingLabelDe}
          </p>
          <p className="pb-2 font-serif text-xl text-stone-500">/ 5</p>
        </div>
        <RatingStars rating={summary.rating} className="mt-3 text-xl" />
        <p className="mt-3 text-sm font-medium tracking-wide text-stone-600">
          {basisLabel}
        </p>
      </div>

      <div className="relative mt-7 border-t border-stone-200/90 pt-7">
        {featuredReview ? (
          <PanelFeaturedQuote review={featuredReview} />
        ) : (
          <PanelGuestbookInvite
            restaurantName={restaurant.name}
            reviewCount={summary.reviewCount}
            footerLine={footerLine}
          />
        )}
      </div>
    </div>
  );
}

function EditorialReviewQuote({
  quote,
  name,
  detail,
}: {
  quote: string;
  name: string;
  detail: string | null;
}) {
  return (
    <article className="relative border-t border-stone-300/70 pt-8">
      <span
        className="pointer-events-none block font-serif text-6xl leading-none text-brand-wine/20"
        aria-hidden
      >
        &ldquo;
      </span>
      <blockquote className="-mt-4 font-serif text-xl leading-relaxed text-stone-800 sm:text-[1.35rem] sm:leading-relaxed">
        {quote}
      </blockquote>
      <div className="mt-6 h-px bg-stone-200" aria-hidden />
      <footer className="mt-4">
        <p className="text-sm font-semibold tracking-wide text-stone-950">
          {name}
        </p>
        {detail ? (
          <p className="mt-1 text-sm text-stone-500">{detail}</p>
        ) : null}
      </footer>
    </article>
  );
}

function locationTrustLabel(
  restaurant: PublicSitePayload["restaurant"],
): string {
  const city = restaurant.city?.trim();
  if (city?.toLowerCase().includes("trier")) {
    return "Trier-Quint";
  }
  if (city) {
    return city;
  }
  return "Trier-Quint";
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
  const featuredReview = reviews[0] ?? null;
  const moreReviews = featuredReview ? reviews.slice(1) : [];
  const moreGridClass = reviewsGridClassName(moreReviews.length);
  const locationLabel = locationTrustLabel(restaurant);

  return (
    <PublicSection id="reviews" surface="creamReviews">
      <div
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_12%_22%,rgba(110,25,25,0.08),transparent_38%),radial-gradient(circle_at_88%_68%,rgba(251,191,36,0.12),transparent_36%)]"
        aria-hidden
      />
      <PublicSectionContainer>
        <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-[1.12fr_0.88fr] lg:items-center lg:gap-12 xl:gap-16">
          <div className="min-w-0 lg:max-w-none">
            <div className="flex items-center gap-3">
              <span
                className="h-px w-10 shrink-0 bg-brand-wine"
                aria-hidden
              />
              <PublicEyebrow tone="onCreamDark" tracking="wide">
                Gästebewertungen
              </PublicEyebrow>
            </div>
            <PublicSectionTitle
              as="h2"
              size="reviews"
              className="mt-5 max-w-xl text-balance"
            >
              Was unsere Gäste über uns sagen
            </PublicSectionTitle>
            <div className="mt-5 max-w-xl space-y-1 text-base leading-relaxed text-stone-600 sm:text-lg">
              <p>
                Ehrliches italienisches Essen und herzliche Gastfreundschaft in
                Trier-Quint.
              </p>
              <p>
                {`Entspannte Abende am Tisch bei ${restaurant.name}, geteilt auf Google und hier kuratiert.`}
              </p>
            </div>

            <LeftTrustStrip locationLabel={locationLabel} />

            <div className="mt-8 flex w-full flex-col gap-3 lg:flex-row lg:flex-nowrap lg:items-stretch lg:gap-3">
              <PublicCta
                variant="wine"
                href={googleReviewSummary.listingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full shrink-0 gap-2 whitespace-nowrap lg:w-auto lg:px-5 lg:text-[0.95rem]"
              >
                <IconExternal className="h-4 w-4 shrink-0" aria-hidden />
                Alle auf Google lesen
              </PublicCta>
              <PublicCta
                variant="cream"
                href={googleReviewSummary.writeReviewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full shrink-0 gap-2 whitespace-nowrap lg:w-auto lg:px-5 lg:text-[0.95rem]"
              >
                <IconPen className="h-4 w-4 shrink-0" aria-hidden />
                Auf Google bewerten
              </PublicCta>
            </div>
          </div>

          <GoogleReviewsShowcasePanel
            summary={googleReviewSummary}
            restaurant={restaurant}
            featuredReview={featuredReview}
          />
        </div>

        {moreReviews.length > 0 ? (
          <div className={`mt-16 sm:mt-20 ${moreGridClass}`}>
            {moreReviews.map((review) => (
              <EditorialReviewQuote
                key={review.id}
                quote={review.quote}
                name={review.name}
                detail={review.detail}
              />
            ))}
          </div>
        ) : null}
      </PublicSectionContainer>
    </PublicSection>
  );
}