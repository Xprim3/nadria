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

    let onScreen = false;
    const sync = () => {
      if (!onScreen || document.hidden) {
        video.pause();
      } else {
        void video.play().catch(() => {
          // Autoplay may be blocked. Leave the poster visible.
        });
      }
    };
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      sync();
    });
    observer.observe(video.closest("#hero") ?? video);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      video.pause();
    };
  }, [reduceMotion]);

  return (
    <div className="hero-interior-frame z-0">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={HERO_POSTER_SRC} alt="" className="hero-interior-bg absolute inset-0" fetchPriority="high" />
      {!reduceMotion && (
        <video
          ref={videoRef}
          className="hero-interior-bg absolute inset-0 opacity-0 transition-opacity duration-500"
          onPlaying={(event) => { event.currentTarget.style.opacity = "1"; }}
          muted
          loop
          playsInline
          preload="none"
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