"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";

const HERO_VIDEO_DESKTOP = "/videos/hero-kitchen.mp4";
const HERO_VIDEO_MOBILE = "/videos/hero-kitchen-mobile.mp4";
const HERO_POSTER_SRC = "/images/hero-kitchen-poster.jpg";

const MOBILE_MEDIA = "(max-width: 768px)";

function subscribeReducedMotion(onStoreChange: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", onStoreChange);
  return () => mq.removeEventListener("change", onStoreChange);
}

function getReducedMotionSnapshot() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getReducedMotionServerSnapshot() {
  return false;
}

export function HeroVideoBackground() {
  const reduceMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot,
  );
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (reduceMotion) return;
    const video = videoRef.current;
    if (!video) return;

    const startPlayback = () => {
      void video.play().catch(() => {
        /* autoplay may be blocked until a gesture */
      });
    };

    const schedule =
      typeof window.requestIdleCallback === "function"
        ? (cb: () => void) =>
            window.requestIdleCallback(cb, { timeout: 2500 })
        : (cb: () => void) => window.setTimeout(cb, 400);

    const idleId = schedule(startPlayback);
    return () => {
      if (typeof window.cancelIdleCallback === "function") {
        window.cancelIdleCallback(idleId as number);
      } else {
        window.clearTimeout(idleId as number);
      }
    };
  }, [reduceMotion]);

  return (
    <div className="hero-interior-frame z-0">
      {reduceMotion ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={HERO_POSTER_SRC}
          alt=""
          className="hero-interior-bg h-full w-full object-cover"
          fetchPriority="high"
        />
      ) : (
        <video
          ref={videoRef}
          className="hero-interior-bg h-full w-full object-cover"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          poster={HERO_POSTER_SRC}
          aria-hidden
        >
          <source
            src={HERO_VIDEO_MOBILE}
            type="video/mp4"
            media={MOBILE_MEDIA}
          />
          <source src={HERO_VIDEO_DESKTOP} type="video/mp4" />
        </video>
      )}
    </div>
  );
}