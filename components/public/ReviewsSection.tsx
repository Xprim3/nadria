import Image from "@/components/AppImage";
import {
  PublicCta,
  PublicEyebrow,
  PublicSection,
  PublicSectionContainer,
  PublicSectionLead,
  PublicSectionTitle,
} from "@/components/public/ui";
import type { PublicSitePayload } from "@/lib/data/public-site";
import type { ResolvedGoogleReviewSummary } from "@/lib/public/google-reviews";
import { reviewsGridClassName } from "@/lib/public/google-reviews";
import {
  selectReviewsEditorialPhotos,
  type EditorialPhoto,
} from "@/lib/public/reviews-editorial";
import type { SVGProps } from "react";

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

function EditorialRatingStrip({
  summary,
  locationLabel,
}: {
  summary: ResolvedGoogleReviewSummary;
  locationLabel: string;
}) {
  return (
    <div
      className="border-y border-stone-300/70 py-6 sm:py-7"
      aria-label={`Google-Bewertung ${summary.ratingLabelDe} von 5, ${summary.reviewCountLabelDe}`}
    >
      <div className="flex flex-wrap items-center gap-3">
        <GoogleMark className="h-6 w-6 shrink-0" />
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-stone-500">
          Google-Bewertung
        </p>
      </div>
      <div className="mt-4 flex flex-wrap items-end gap-x-4 gap-y-2">
        <p className="font-serif text-5xl leading-none text-stone-950 sm:text-6xl">
          {summary.ratingLabelDe}
        </p>
        <RatingStars rating={summary.rating} className="text-xl sm:pb-1" />
      </div>
      <p className="mt-3 text-sm font-medium tracking-wide text-stone-600">
        {summary.reviewCountLabelDe}
      </p>
      <ul className="mt-5 flex flex-col gap-2.5 text-sm text-stone-600 sm:flex-row sm:flex-wrap sm:gap-x-6">
        <li className="flex items-center gap-2">
          <IconPin className="h-4 w-4 shrink-0 text-brand-wine" aria-hidden />
          <span>{locationLabel}</span>
        </li>
        <li className="flex items-center gap-2">
          <IconClock className="h-4 w-4 shrink-0 text-brand-wine" aria-hidden />
          <span>Seit 2008 in Trier-Quint</span>
        </li>
        <li className="flex items-center gap-2">
          <IconCheck className="h-4 w-4 shrink-0 text-brand-wine" aria-hidden />
          <span>Echte Google-Bewertungen</span>
        </li>
      </ul>
    </div>
  );
}

function EditorialPhotoFrame({
  photo,
  priority = false,
  className = "",
  sizes,
}: {
  photo: EditorialPhoto;
  priority?: boolean;
  className?: string;
  sizes: string;
}) {
  return (
    <figure
      className={`relative overflow-hidden bg-stone-200 shadow-[0_22px_70px_rgba(68,64,60,0.16)] ring-1 ring-stone-900/8 ${className}`}
    >
      <Image
        src={photo.src}
        alt={photo.alt}
        fill
        className="object-cover"
        sizes={sizes}
        priority={priority}
      />
      <div
        className="pointer-events-none absolute inset-0 bg-linear-to-t from-stone-950/20 via-transparent to-amber-50/10"
        aria-hidden
      />
      {photo.caption ? (
        <figcaption className="absolute bottom-0 left-0 right-0 bg-linear-to-t from-stone-950/55 to-transparent px-4 pb-4 pt-10 text-sm font-medium text-white">
          {photo.caption}
        </figcaption>
      ) : null}
    </figure>
  );
}

function EditorialPhotosColumn({
  primary,
  secondary,
}: {
  primary: EditorialPhoto;
  secondary: EditorialPhoto | null;
}) {
  return (
    <div className="relative w-full min-w-0 max-w-xl justify-self-center lg:max-w-none lg:justify-self-end">
      <div
        className={`relative px-1 sm:px-0 ${secondary ? "pb-4 lg:pb-10" : ""}`}
      >
        <EditorialPhotoFrame
          photo={primary}
          priority
          className="aspect-4/5 w-full border border-stone-900/10"
          sizes="(min-width: 1024px) 34vw, (min-width: 768px) 50vw, 92vw"
        />
        {secondary ? (
          <>
            <EditorialPhotoFrame
              photo={secondary}
              className="mt-4 aspect-5/4 w-full border border-stone-900/10 lg:hidden"
              sizes="(min-width: 768px) 50vw, 92vw"
            />
            <EditorialPhotoFrame
              photo={secondary}
              className="absolute -bottom-6 right-4 z-10 hidden aspect-5/4 w-[46%] border border-white/80 lg:block"
              sizes="(min-width: 1024px) 16vw, 42vw"
            />
          </>
        ) : null}
      </div>
      <p className="mt-6 text-center font-serif text-sm italic text-stone-500 lg:text-right">
        Ein Abend bei Pizzeria Adria in Trier-Quint
      </p>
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
  gallery,
}: {
  restaurant: PublicSitePayload["restaurant"];
  reviews: PublicSitePayload["reviews"];
  googleReviewSummary: ResolvedGoogleReviewSummary;
  gallery: PublicSitePayload["gallery"];
}) {
  const gridClass = reviewsGridClassName(reviews.length);
  const photos = selectReviewsEditorialPhotos(
    gallery,
    restaurant.aboutImageUrl,
    restaurant.aboutDetailImageUrl,
  );
  const locationLabel = locationTrustLabel(restaurant);

  return (
    <PublicSection id="reviews" surface="creamReviews">
      <div
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_12%_22%,rgba(110,25,25,0.08),transparent_38%),radial-gradient(circle_at_88%_68%,rgba(251,191,36,0.12),transparent_36%)]"
        aria-hidden
      />
      <PublicSectionContainer>
        <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-2 lg:gap-14 xl:gap-16">
          <div className="min-w-0 max-w-xl lg:max-w-none">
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
              className="mt-5 max-w-lg text-balance"
            >
              Was unsere Gäste über uns sagen
            </PublicSectionTitle>
            <PublicSectionLead className="mt-5 max-w-lg">
              {`Ehrliches italienisches Essen, herzliche Gastfreundschaft und entspannte Abende am Tisch bei ${restaurant.name}.`}
            </PublicSectionLead>

            <div className="mt-8">
              <EditorialRatingStrip
                summary={googleReviewSummary}
                locationLabel={locationLabel}
              />
            </div>

            <div className="mt-8 flex w-full flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-stretch">
              <PublicCta
                variant="wine"
                href={googleReviewSummary.listingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full gap-2 sm:min-w-[15rem]"
              >
                <IconExternal className="h-4 w-4 shrink-0" aria-hidden />
                Alle Bewertungen auf Google lesen
              </PublicCta>
              <PublicCta
                variant="cream"
                href={googleReviewSummary.writeReviewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full gap-2 sm:min-w-[15rem]"
              >
                <IconPen className="h-4 w-4 shrink-0" aria-hidden />
                Auf Google bewerten
              </PublicCta>
            </div>
          </div>

          <EditorialPhotosColumn
            primary={photos.primary}
            secondary={photos.secondary}
          />
        </div>

        {reviews.length > 0 ? (
          <div className={`mt-16 sm:mt-20 ${gridClass}`}>
            {reviews.map((review) => (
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