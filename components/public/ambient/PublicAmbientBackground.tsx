"use client";

import {
  STAR_COLORS,
  createStarfield,
  starAlpha,
  starCountForWidth,
  type Star,
} from "@/lib/public/starfield";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from "react";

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

function isPublicPath(pathname: string | null) {
  if (!pathname) return false;
  return !pathname.startsWith("/admin");
}

export function PublicAmbientBackground() {
  const pathname = usePathname();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const starsRef = useRef<Star[]>([]);
  const rafRef = useRef<number>(0);
  const pointerRef = useRef({ x: 0, y: 0 });
  const scrollRef = useRef(0);
  const reduceMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot,
  );

  const show = isPublicPath(pathname);

  useLayoutEffect(() => {
    if (!show) {
      document.documentElement.removeAttribute("data-public-ambient");
      return;
    }
    document.documentElement.setAttribute("data-public-ambient", "");
    return () => {
      document.documentElement.removeAttribute("data-public-ambient");
    };
  }, [show]);

  useEffect(() => {
    if (!show) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 640 ? 1.25 : 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      starsRef.current = createStarfield(w, h, starCountForWidth(w));
    };

    const onScroll = () => {
      scrollRef.current = window.scrollY;
    };

    const onPointerMove = (event: PointerEvent) => {
      if (window.innerWidth < 768) return;
      const nx = (event.clientX / window.innerWidth - 0.5) * 2;
      const ny = (event.clientY / window.innerHeight - 0.5) * 2;
      pointerRef.current = { x: nx, y: ny };
    };

    resize();
    onScroll();
    window.addEventListener("resize", resize);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    const draw = (timeMs: number) => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      const scrollShift = reduceMotion ? 0 : scrollRef.current * 0.08;
      const parallaxX = reduceMotion ? 0 : pointerRef.current.x * 10;
      const parallaxY = reduceMotion ? 0 : pointerRef.current.y * 8;

      for (const star of starsRef.current) {
        const px = star.x + parallaxX * star.parallax;
        const py =
          ((star.y + scrollShift * star.parallax) % (h + 40)) - 20 + parallaxY * star.parallax;
        const alpha = starAlpha(star, timeMs, reduceMotion);
        ctx.beginPath();
        ctx.fillStyle = `${STAR_COLORS[star.color]}${alpha})`;
        ctx.arc(px, py, star.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!reduceMotion) {
        rafRef.current = window.requestAnimationFrame(draw);
      }
    };

    if (reduceMotion) {
      draw(0);
    } else {
      rafRef.current = window.requestAnimationFrame(draw);
    }

    return () => {
      window.cancelAnimationFrame(rafRef.current);
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onPointerMove);
    };
  }, [show, reduceMotion]);

  if (!show) return null;

  return (
    <div
      className="public-ambient-root pointer-events-none fixed inset-0 z-0 overflow-hidden"
      aria-hidden
    >
      <div className="public-ambient-base absolute inset-0" />
      <div className="public-ambient-pattern absolute inset-0" />
      <canvas ref={canvasRef} className="public-ambient-canvas absolute inset-0" />
    </div>
  );
}