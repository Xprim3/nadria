"use client";

import { cn } from "@/lib/cn";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

/** Same subline as the homepage hero — no new marketing copy. */
export const HOME_SCROLL_REVEAL_COPY =
  "Ein herzlicher Ort für italienisches Essen." as const;

const DEFAULT_IMAGE_SRC = "/images/hero-kitchen-poster.jpg";
const DEFAULT_IMAGE_ALT = "Blick in die Küche der Pizzeria Adria";

/** Vertical travel as a fraction of band height (image is scaled taller to hide edges). */
const PARALLAX_TRAVEL_RATIO = 0.42;
const PARALLAX_IMAGE_SCALE = 1.14;

function parallaxOffsetForBand(rect: DOMRect, viewportHeight: number) {
  const span = rect.height + viewportHeight;
  if (span <= 0) return 0;
  const progress = Math.max(0, Math.min(1, (viewportHeight - rect.top) / span));
  return (progress - 0.5) * rect.height * PARALLAX_TRAVEL_RATIO;
}

export function HomeScrollRevealBand({
  imageSrc = DEFAULT_IMAGE_SRC,
  imageAlt = DEFAULT_IMAGE_ALT,
  overlayText = HOME_SCROLL_REVEAL_COPY,
}: {
  imageSrc?: string;
  imageAlt?: string;
  overlayText?: string | null;
}) {
  const showOverlay = Boolean(overlayText?.trim());
  const bandRef = useRef<HTMLElement | null>(null);
  const [parallaxY, setParallaxY] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(true);

  useLayoutEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduceMotion(mq.matches);
    if (mq.matches) return;

    const measure = () => {
      const band = bandRef.current;
      if (!band) return;
      setParallaxY(parallaxOffsetForBand(band.getBoundingClientRect(), window.innerHeight));
    };
    measure();
    window.addEventListener("resize", measure, { passive: true });
    return () => window.removeEventListener("resize", measure);
  }, []);

  useEffect(() => {
    if (reduceMotion) return;

    let rafId = 0;
    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const band = bandRef.current;
        if (!band) return;
        setParallaxY(
          parallaxOffsetForBand(band.getBoundingClientRect(), window.innerHeight),
        );
      });
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
    };
  }, [reduceMotion]);

  const imageTransform = reduceMotion
    ? "translate(-50%, -50%) scale(1.06)"
    : `translate(-50%, calc(-50% + ${parallaxY}px)) scale(${PARALLAX_IMAGE_SCALE})`;

  return (
    <section
      ref={bandRef}
      id="home-scroll-band"
      className={cn(
        "relative w-full overflow-hidden",
        "h-[min(52svh,26rem)] sm:h-[min(58svh,30rem)] lg:h-[670px]",
      )}
      aria-label={showOverlay ? undefined : imageAlt}
      {...(showOverlay ? { "aria-labelledby": "home-scroll-band-copy" } : {})}
    >
      <div
        data-scroll-bg
        data-parallax-y={Math.round(parallaxY * 100) / 100}
        className="absolute left-1/2 top-1/2 h-[132%] w-[108%] max-w-none bg-cover bg-center bg-no-repeat will-change-transform"
        style={{
          backgroundImage: `url(${imageSrc})`,
          transform: imageTransform,
        }}
        role="img"
        aria-label={imageAlt}
      />
      <div
        className="pointer-events-none absolute inset-0 bg-luxury-dark/55"
        aria-hidden
      />
      {showOverlay ? (
        <div className="relative flex h-full items-center justify-center px-[max(1.25rem,calc((100vw-100%)/2))] sm:px-8">
          <p
            id="home-scroll-band-copy"
            className="max-w-[min(42rem,92vw)] text-center font-luxury-serif text-[clamp(1.65rem,4.2vw,2.75rem)] leading-[1.2] font-normal tracking-tight text-luxury-cream"
          >
            {overlayText}
          </p>
        </div>
      ) : null}
    </section>
  );
}