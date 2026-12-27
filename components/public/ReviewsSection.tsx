"use client";

import Image from "@/components/AppImage";
import { LuxuryPillLink } from "@/components/public/luxury/LuxuryPillLink";
import { luxuryWrapClass } from "@/components/public/luxury/styles";
import { cn } from "@/lib/cn";
import type { PublicSitePayload } from "@/lib/data/public-site";
import { resolvePublicReviews } from "@/lib/public/adria-google-reviews";
import type { ResolvedGoogleReviewSummary } from "@/lib/public/google-reviews";
import {
  formatGoogleGuestRatedLineDe,
  formatGoogleReviewAttributionDe,
} from "@/lib/public/google-reviews";
import { useEffect, useState } from "react";

type ReviewRow = PublicSitePayload["reviews"][number];

const REVIEWS_BAND_PHOTO_SRC = "/images/about7.jpeg";

function RatingStars({ rating }: { rating: number }) {
  const rounded = Math.min(5, Math.max(0, Math.round(rating * 2) / 2));
  return (
    <div className="flex items-center gap-1" aria-hidden>
      {Array.from({ length: 5 }).map((_, index) => {
        const filled = rounded >= index + 1;
        const half = !filled && rounded >= index + 0.5 && rounded < index + 1;
        return (
          <span
            key={index}
            className={
              filled || half
                ? "font-luxury-sans text-[1.15rem] leading-none text-luxury-gold sm:text-[1.35rem]"
                : "font-luxury-sans text-[1.15rem] leading-none text-luxury-cream/25 sm:text-[1.35rem]"
            }
          >
            ★
          </span>
        );
      })}
    </div>
  );
}

function ReviewSlide({
  review,
  active,
}: {
  review: ReviewRow;
  active: boolean;
}) {
  return (
    <figure
      className={cn(
        "absolute inset-x-0 top-0 mx-auto flex w-full max-w-[40rem] flex-col items-center px-1 text-center transition-opacity duration-700 ease-out motion-reduce:transition-none",
        active ? "opacity-100" : "pointer-events-none opacity-0",
      )}
      aria-hidden={!active}
    >
      <blockquote className="line-clamp-6 font-luxury-serif text-[clamp(0.95rem,2.1vw,1.2rem)] leading-[1.55] font-normal text-pretty text-luxury-cream italic sm:line-clamp-5">
        &ldquo;{review.quote}&rdquo;
      </blockquote>
      <figcaption className="mt-5 sm:mt-6">
        <p className="font-luxury-serif text-[clamp(0.98rem,1.8vw,1.2rem)] leading-snug text-luxury-cream">
          {review.name}
        </p>
        <p className="mt-2.5 font-luxury-sans text-[0.65rem] font-medium tracking-[0.22em] text-luxury-gold uppercase sm:text-[0.7rem]">
          {formatGoogleReviewAttributionDe(review.name)}
        </p>
      </figcaption>
    </figure>
  );
}

export function ReviewsSection({
  reviews,
  googleReviewSummary,
}: {
  restaurant: PublicSitePayload["restaurant"];
  reviews: PublicSitePayload["reviews"];
  googleReviewSummary: ResolvedGoogleReviewSummary;
}) {
  const activeReviews = resolvePublicReviews(reviews);
  const [activeIndex, setActiveIndex] = useState(0);
  const hasQuotes = activeReviews.length > 0;
  const safeIndex = hasQuotes
    ? Math.min(activeIndex, activeReviews.length - 1)
    : 0;
  const guestLine = formatGoogleGuestRatedLineDe(googleReviewSummary.reviewCount);

  useEffect(() => {
    if (activeReviews.length <= 1) return;
    const id = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % activeReviews.length);
    }, 9000);
    return () => window.clearInterval(id);
  }, [activeReviews.length, activeIndex]);

  return (
    <section
      id="reviews"
      className="scroll-mt-header relative isolate overflow-hidden text-luxury-cream"
      aria-labelledby="reviews-title"
    >
      <div className="absolute inset-0" aria-hidden>
        <Image
          src={REVIEWS_BAND_PHOTO_SRC}
          alt=""
          fill
          className="object-cover object-[50%_45%]"
          sizes="100vw"
          priority={false}
        />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(10,7,5,0.78)_0%,rgba(10,7,5,0.86)_45%,rgba(10,7,5,0.9)_100%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_65%_at_50%_40%,rgba(10,7,5,0.2)_0%,rgba(10,7,5,0.55)_100%)]" />
      </div>

      <div
        className={`relative z-10 flex min-h-[30rem] flex-col items-center justify-center py-18 text-center sm:min-h-[34rem] sm:py-22 lg:min-h-[36rem] lg:py-24 ${luxuryWrapClass}`}
      >
        <div className="flex flex-col items-center">
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2">
            <p
              id="reviews-title"
              className="font-luxury-serif text-[clamp(3rem,8vw,4.75rem)] leading-none tracking-tight text-luxury-cream"
            >
              {googleReviewSummary.ratingLabelDe}
            </p>
            <RatingStars rating={googleReviewSummary.rating} />
          </div>
          <p className="mt-3 font-luxury-sans text-sm text-luxury-cream/75 sm:text-[0.95rem]">
            <a
              href={googleReviewSummary.listingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="transition hover:text-luxury-gold"
            >
              {guestLine}
            </a>
          </p>
        </div>

        {hasQuotes ? (
          <div
            className="relative mt-9 w-full min-h-[14.5rem] overflow-hidden sm:mt-10 sm:min-h-[16rem] lg:mt-11"
            aria-live="polite"
          >
            {activeReviews.map((review, index) => (
              <ReviewSlide
                key={review.id}
                review={review}
                active={index === safeIndex}
              />
            ))}
          </div>
        ) : (
          <p className="mt-10 max-w-xl font-luxury-sans text-base leading-relaxed text-luxury-cream/70 sm:mt-12 sm:text-[1.05rem]">
            Lesen Sie aktuelle Gästestimmen direkt auf Google.
          </p>
        )}

        {activeReviews.length > 1 ? (
          <div
            className="mt-8 flex items-center justify-center gap-2.5 sm:mt-9"
            role="tablist"
            aria-label="Bewertungen"
          >
            {activeReviews.map((review, index) => {
              const selected = index === safeIndex;
              return (
                <button
                  key={review.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-label={`Bewertung ${index + 1} von ${activeReviews.length}`}
                  className={
                    selected
                      ? "h-2.5 w-2.5 rounded-full bg-luxury-gold-fill transition"
                      : "h-2.5 w-2.5 rounded-full bg-luxury-cream/30 transition hover:bg-luxury-cream/55"
                  }
                  onClick={() => setActiveIndex(index)}
                />
              );
            })}
          </div>
        ) : null}

        <div className="mt-8 flex w-full max-w-xl flex-col items-stretch justify-center gap-3 sm:mt-9 sm:flex-row sm:items-center sm:justify-center sm:gap-4">
          <LuxuryPillLink
            href={googleReviewSummary.listingUrl}
            variant="outline"
            external
            className="w-full justify-center sm:w-auto"
          >
            Bewertungen ansehen
          </LuxuryPillLink>
          <LuxuryPillLink
            href={googleReviewSummary.writeReviewUrl}
            external
            className="w-full justify-center sm:w-auto"
          >
            Auf Google bewerten
          </LuxuryPillLink>
        </div>
      </div>
    </section>
  );
}
