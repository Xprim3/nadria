"use client";

import { cn } from "@/lib/cn";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

/** Same subline as the homepage hero — no new marketing copy. */
export const HOME_SCROLL_REVEAL_COPY =
  "Ein herzlicher Ort für italienisches Essen." as const;

const DEFAULT_IMAGE_SRC = "/images/home-scroll-band-feast.jpg";
const DEFAULT_IMAGE_ALT =
  "Italienisches Festmahl mit Pizza, Pasta und Antipasti auf dunklem Holztisch";

/** 0 when band enters from below, 1 when it leaves upward. */
function scrollProgressForBand(rect: DOMRect, viewportHeight: number) {
  const span = rect.height + viewportHeight;
  if (span <= 0) return 0;
  return Math.max(0, Math.min(1, (viewportHeight - rect.top) / span));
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
  const [shadowProgress, setShadowProgress] = useState(0.5);
  const reduceMotion = useSyncExternalStore(
    (onStoreChange) => {
      const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      mq.addEventListener("change", onStoreChange);
      return () => mq.removeEventListener("change", onStoreChange);
    },
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => true,
  );

  const measure = () => {
    const band = bandRef.current;
    if (!band) return;
    setShadowProgress(
      scrollProgressForBand(band.getBoundingClientRect(), window.innerHeight),
    );
  };

  useLayoutEffect(() => {
    measure();
    window.addEventListener("resize", measure, { passive: true });
    return () => window.removeEventListener("resize", measure);
  }, []);

  useEffect(() => {
    if (reduceMotion) return;

    let rafId = 0;
    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(measure);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
    };
  }, [reduceMotion]);

  const shadowTravel = reduceMotion ? 0 : (shadowProgress - 0.5) * 28;
  const vignetteStrength = 0.34 + shadowProgress * 0.22;

  return (
    <section
      ref={bandRef}
      id="home-scroll-band"
      className={cn(
        "relative w-full overflow-hidden",
        "h-[min(52svh,26rem)] sm:h-[min(58svh,30rem)] lg:h-[670px]",
      )}
      aria-label={showOverlay ? undefined : imageAlt}
      data-shadow-progress={Math.round(shadowProgress * 1000) / 1000}
      {...(showOverlay ? { "aria-labelledby": "home-scroll-band-copy" } : {})}
    >
      <div
        data-scroll-bg
        data-parallax-y="0"
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url(${imageSrc})` }}
        role="img"
        aria-label={imageAlt}
      />

      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_85%_70%_at_50%_48%,rgba(33,21,14,0.12)_0%,rgba(33,21,14,0.38)_100%)]"
        aria-hidden
      />

      <div
        data-scroll-shadow
        className="pointer-events-none absolute inset-0 will-change-transform motion-reduce:transform-none"
        style={{
          transform: `translate3d(0, ${shadowTravel}%, 0)`,
          background: `linear-gradient(
            180deg,
            rgba(12, 8, 6, ${(0.08 + vignetteStrength * 0.35).toFixed(3)}) 0%,
            rgba(12, 8, 6, ${(0.02 + vignetteStrength * 0.08).toFixed(3)}) 38%,
            rgba(12, 8, 6, ${(0.12 + vignetteStrength * 0.28).toFixed(3)}) 72%,
            rgba(12, 8, 6, ${(0.28 + vignetteStrength * 0.42).toFixed(3)}) 100%
          )`,
        }}
        aria-hidden
      />

      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_55%_42%_at_50%_50%,rgba(8,5,3,0.55)_0%,rgba(8,5,3,0)_72%)] opacity-80"
        aria-hidden
      />

      {showOverlay ? (
        <div className="relative z-10 flex h-full items-center justify-center px-[max(1.25rem,calc((100vw-100%)/2))] sm:px-8">
          <p
            id="home-scroll-band-copy"
            className="max-w-[min(42rem,92vw)] text-balance text-center font-luxury-serif text-[clamp(1.65rem,4.2vw,2.75rem)] leading-[1.2] font-normal tracking-tight text-luxury-cream drop-shadow-[0_2px_24px_rgba(8,5,3,0.65)]"
          >
            {overlayText}
          </p>
        </div>
      ) : null}
    </section>
  );
}