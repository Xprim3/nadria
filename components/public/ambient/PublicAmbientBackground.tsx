"use client";

import {
  STAR_COLORS,
  STAR_PARALLAX_PX,
  STAR_POINTER_LERP,
  STAR_SCROLL_DRIFT,
  createStarfield,
  starAlpha,
  starCountForViewport,
  type Star,
} from "@/lib/public/starfield";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef, useSyncExternalStore } from "react";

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
  if (!pathname) return true;
  return !pathname.startsWith("/admin");
}

export function PublicAmbientBackground() {
  const pathname = usePathname();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const starsRef = useRef<Star[]>([]);
  const rafRef = useRef<number>(0);
  const lastDrawMsRef = useRef(0);
  const pointerTargetRef = useRef({ x: 0.5, y: 0.5 });
  const pointerSmoothRef = useRef({ x: 0.5, y: 0.5 });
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

  useLayoutEffect(() => {
    if (!show) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(
        window.devicePixelRatio || 1,
        window.innerWidth < 640 ? 1.25 : 1.75,
      );
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      starsRef.current = createStarfield(
        w,
        h,
        starCountForViewport(w, h),
      );
    };

    // Keep the last canvas frame during rapid swipes. Do not accumulate a
    // large parallax offset that would jump when the viewport settles.
    let lastY = window.scrollY;
    let lastTime = performance.now();
    let holdUntil = 0;
    const onScroll = () => {
      const now = performance.now();
      const delta = window.scrollY - lastY;
      if (Math.abs(delta) > Math.max(10, now - lastTime)) holdUntil = now + 100;
      if (now >= holdUntil) scrollRef.current += delta;
      lastTime = now;
      lastY = window.scrollY;
    };

    const onPointerMove = (event: PointerEvent) => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (w <= 0 || h <= 0) return;
      pointerTargetRef.current = {
        x: event.clientX / w,
        y: event.clientY / h,
      };
    };

    resize();
    onScroll();
    window.addEventListener("resize", resize);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    const FRAME_MS = 1000 / (window.matchMedia("(pointer: coarse)").matches ? 20 : 30);

    const draw = (timeMs: number) => {
      if (!reduceMotion) {
        if (timeMs < holdUntil || timeMs - lastDrawMsRef.current < FRAME_MS) {
          rafRef.current = window.requestAnimationFrame(draw);
          return;
        }
        lastDrawMsRef.current = timeMs;
      }

      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);
      ctx.shadowBlur = 0;

      const smooth = pointerSmoothRef.current;
      const target = pointerTargetRef.current;
      if (!reduceMotion) {
        smooth.x += (target.x - smooth.x) * STAR_POINTER_LERP;
        smooth.y += (target.y - smooth.y) * STAR_POINTER_LERP;
      } else {
        smooth.x = 0.5;
        smooth.y = 0.5;
      }

      const pointerOffsetX = smooth.x - 0.5;
      const pointerOffsetY = smooth.y - 0.5;
      const scrollY = scrollRef.current;

      for (const star of starsRef.current) {
        const parallaxX = reduceMotion
          ? 0
          : pointerOffsetX * star.depth * STAR_PARALLAX_PX;
        const parallaxY = reduceMotion
          ? 0
          : pointerOffsetY * star.depth * STAR_PARALLAX_PX;
        const scrollShift = reduceMotion ? 0 : scrollY * STAR_SCROLL_DRIFT * star.depth;

        const px = star.x + parallaxX;
        const py = ((star.y + scrollShift) % (h + 48)) - 24 + parallaxY;
        const alpha = starAlpha(star, timeMs, reduceMotion);

        const fill = `${STAR_COLORS[star.color]}${alpha})`;
        if (star.color === "gold") {
          ctx.shadowBlur = 6;
          ctx.shadowColor = "rgba(232, 197, 142, 0.62)";
        } else {
          ctx.shadowBlur = 0;
        }
        ctx.beginPath();
        ctx.fillStyle = fill;
        ctx.arc(px, py, star.radius, 0, Math.PI * 2);
        ctx.fill();
        if (star.radius > 1.35 && !reduceMotion) {
          ctx.shadowBlur = 0;
          ctx.beginPath();
          ctx.fillStyle = `${STAR_COLORS[star.color]}${Math.min(1, alpha * 0.55)})`;
          ctx.arc(px, py, star.radius * 0.45, 0, Math.PI * 2);
          ctx.fill();
        }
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
      <canvas ref={canvasRef} className="public-ambient-canvas absolute inset-0" />
    </div>
  );
}