"use client";

import { LuxurySectionEyebrow } from "@/components/public/luxury/LuxurySectionEyebrow";
import { cn } from "@/lib/cn";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

export const KITCHEN_PARALLAX_IMAGE_SRC = "/images/home-scroll-band-feast.jpg" as const;
export const KITCHEN_PARALLAX_IMAGE_ALT =
  "Italienisches Festmahl mit Pizza, Pasta und Antipasti auf dunklem Holztisch" as const;

export const KITCHEN_PARALLAX_EYEBROW = "Aus unserer Küche" as const;
export const KITCHEN_PARALLAX_HEADLINE_BEFORE = "Ein Festmahl, das sich nach " as const;
export const KITCHEN_PARALLAX_HEADLINE_HIGHLIGHT = "zusammen" as const;
export const KITCHEN_PARALLAX_HEADLINE_AFTER = " anfühlt." as const;
export const KITCHEN_PARALLAX_BODY =
  "Holzofenpizza, hausgemachte Pasta und Antipasti, serviert mit der Wärme, die unsere Küche seit 2008 in Trier-Quint prägt." as const;

/** Adria-tinted cinematic overlays (Qissa-inspired opacity structure). */
const CINEMATIC_LINEAR =
  "linear-gradient(to bottom, rgba(20, 13, 9, 0.72) 0%, rgba(20, 13, 9, 0.42) 45%, rgba(20, 13, 9, 0.82) 100%)";
const CINEMATIC_RADIAL =
  "radial-gradient(ellipse 80% 100% at center, transparent 0%, rgba(20, 13, 9, 0.4) 100%)";

const REVEAL_EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const REVEAL_MS = 1000;

function subscribeReducedMotion(onChange: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

function usePrefersReducedMotion() {
  return useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => true,
  );
}

function useDesktopFixedBackground() {
  return useSyncExternalStore(
    (onChange) => {
      const mq = window.matchMedia("(min-width: 1024px) and (hover: hover) and (pointer: fine)");
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    },
    () => {
      const ua = navigator.userAgent;
      if (/iPhone|iPad|iPod|Android/i.test(ua)) return false;
      return window.matchMedia("(min-width: 1024px) and (hover: hover) and (pointer: fine)").matches;
    },
    () => false,
  );
}

export function KitchenCinematicParallaxSection({
  imageSrc = KITCHEN_PARALLAX_IMAGE_SRC,
  imageAlt = KITCHEN_PARALLAX_IMAGE_ALT,
}: {
  imageSrc?: string;
  imageAlt?: string;
}) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const bgRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const reduceMotion = usePrefersReducedMotion();
  const useFixedBg = useDesktopFixedBackground();
  const [revealed, setRevealed] = useState(false);
  const showRevealed = reduceMotion || revealed;

  const applyMobileParallax = useCallback(() => {
    if (useFixedBg || reduceMotion) return;
    const section = sectionRef.current;
    const bg = bgRef.current;
    if (!section || !bg) return;
    const rect = section.getBoundingClientRect();
    const vh = window.innerHeight;
    const span = rect.height + vh;
    if (span <= 0) return;
    const progress = (vh - rect.top) / span;
    const shift = (progress - 0.5) * 36;
    bg.style.transform = `translate3d(0, ${shift.toFixed(2)}px, 0) scale(1.12)`;
  }, [reduceMotion, useFixedBg]);

  useEffect(() => {
    if (reduceMotion) {
      setRevealed(true);
      return;
    }
    const target = contentRef.current;
    if (!target) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setRevealed(true);
          observer.disconnect();
        }
      },
      { threshold: 0.28, rootMargin: "0px 0px -8% 0px" },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [reduceMotion]);

  useEffect(() => {
    if (useFixedBg || reduceMotion) {
      const bg = bgRef.current;
      if (bg) bg.style.transform = "";
      return;
    }
    let rafId = 0;
    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(applyMobileParallax);
    };
    applyMobileParallax();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [applyMobileParallax, reduceMotion, useFixedBg]);

  return (
    <section
      ref={sectionRef}
      id="kitchen-parallax"
      className="relative isolate w-full overflow-hidden"
      style={{ height: "clamp(85svh, 88svh, 90svh)" }}
      aria-labelledby="kitchen-parallax-title"
    >
      <div
        ref={bgRef}
        data-kitchen-parallax-bg
        data-fixed-bg={useFixedBg ? "true" : "false"}
        className={cn(
          "absolute inset-0 bg-cover bg-center bg-no-repeat will-change-transform motion-reduce:transform-none",
          useFixedBg && "kitchen-parallax-bg-fixed",
        )}
        style={{ backgroundImage: `url(${imageSrc})` }}
        role="img"
        aria-label={imageAlt}
      />

      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: `${CINEMATIC_LINEAR}, ${CINEMATIC_RADIAL}` }}
        aria-hidden
      />

      <div
        ref={contentRef}
        className={cn(
          "relative z-10 flex h-full w-full items-center justify-center px-[max(1.25rem,calc((100vw-100%)/2+1.25rem))] py-10 sm:px-8",
          !reduceMotion && "transition-[opacity,transform] will-change-[opacity,transform]",
        )}
        style={
          reduceMotion
            ? undefined
            : {
                transitionDuration: `${REVEAL_MS}ms`,
                transitionTimingFunction: REVEAL_EASE,
                opacity: showRevealed ? 1 : 0,
                transform: showRevealed ? "translateY(0)" : "translateY(34px)",
              }
        }
      >
        <div className="max-w-[min(40rem,92vw)] text-center">
          <LuxurySectionEyebrow centered className="tracking-[0.32em] sm:tracking-[0.36em]">
            {KITCHEN_PARALLAX_EYEBROW}
          </LuxurySectionEyebrow>
          <h2
            id="kitchen-parallax-title"
            className="mt-6 font-luxury-serif text-[clamp(2.15rem,5.4vw,3.75rem)] leading-[1.08] font-normal tracking-tight text-balance text-luxury-cream sm:mt-8"
          >
            {KITCHEN_PARALLAX_HEADLINE_BEFORE}
            <span className="font-luxury-display text-luxury-gold italic">
              {KITCHEN_PARALLAX_HEADLINE_HIGHLIGHT}
            </span>
            {KITCHEN_PARALLAX_HEADLINE_AFTER}
          </h2>
          <p className="mx-auto mt-6 max-w-[min(34rem,88vw)] font-luxury-sans text-[clamp(1rem,2.2vw,1.12rem)] leading-[1.75] text-luxury-cream/82 sm:mt-8 sm:leading-[1.85]">
            {KITCHEN_PARALLAX_BODY}
          </p>
        </div>
      </div>
    </section>
  );
}