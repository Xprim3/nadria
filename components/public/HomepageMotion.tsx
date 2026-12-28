"use client";

import { useEffect } from "react";

// Observe small pieces individually so tall sections work in landscape, too.
const targets = [
  "#about header", "#about figure img", "#about article > svg",
  "#about article h3", "#about article > div p", "#about blockquote",
  "#about aside section", "#teller-title", "#teller [role=region]",
  "#kitchen-parallax-title", "#menu", "#lieferung", "#reservations",
  "#featured-title", "#featured li", "#reviews-title", "#reviews-title + div",
  "#reviews [aria-live]", "#reviews > div:last-child > div:last-child",
  "#contact h2", "#contact article", "#contact iframe",
  "#footer > div > div:first-child > *", "#footer > div > div:last-child",
].join(",");

export function HomepageMotion() {
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const nodes = document.querySelectorAll<HTMLElement>(targets);
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const node = entry.target;
        if (!entry.isIntersecting) {
          if (entry.boundingClientRect.top >= window.innerHeight) {
            node.classList.add("home-ready");
          }
          continue;
        }
        observer.unobserve(node);
        // Initial visible content and deep links should never flash or wait.
        if (node.classList.contains("home-ready")) {
          node.classList.replace("home-ready", "home-enter");
        }
      }
    }, { rootMargin: "0px 0px -64px 0px" });

    const reset = () => {
      observer.disconnect();
      nodes.forEach((node) => node.classList.remove("home-enter", "home-ready"));
    };
    const start = () => {
      if (!motion.matches) nodes.forEach((node) => observer.observe(node));
    };
    const onChange = () => {
      reset();
      start();
    };
    start();
    motion.addEventListener("change", onChange);
    return () => {
      reset();
      motion.removeEventListener("change", onChange);
    };
  }, []);
  return null;
}
