export type Star = {
  x: number;
  y: number;
  radius: number;
  baseAlpha: number;
  twinkleSpeed: number;
  twinklePhase: number;
  /** 0.1 (near) – 1.0 (far); drives parallax strength */
  depth: number;
  color: "cream" | "gold";
};

export const STAR_COLORS = {
  cream: "rgba(255, 247, 235, ",
  gold: "rgba(255, 228, 170, ",
} as const;

/** Qissa-like density with a modest cap to limit canvas work on large screens. */
export function starCountForViewport(width: number, height: number) {
  const areaCap = width < 768 ? 175 : 210;
  return Math.min(areaCap, Math.floor((width * height) / 6800));
}

/** @deprecated Use starCountForViewport */
export function starCountForWidth(width: number) {
  return starCountForViewport(width, 900);
}

/** Deterministic PRNG for stable star layouts per viewport size. */
export function createStarfield(width: number, height: number, count: number): Star[] {
  const stars: Star[] = [];
  let seed = Math.floor(width * 13 + height * 7 + count * 31);
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < count; i += 1) {
    const color: Star["color"] = rand() < 0.18 ? "gold" : "cream";
    stars.push({
      x: rand() * width,
      y: rand() * height,
      radius: 0.7 + rand() * 1.55,
      baseAlpha: 0.72 + rand() * 0.28,
      twinkleSpeed: 0.22 + rand() * 0.85,
      twinklePhase: rand() * Math.PI * 2,
      depth: 0.1 + rand() * 0.9,
      color,
    });
  }
  return stars;
}

export function starAlpha(star: Star, timeMs: number, reducedMotion: boolean) {
  if (reducedMotion) return star.baseAlpha;
  const pulse =
    0.62 + 0.38 * Math.sin(timeMs * 0.001 * star.twinkleSpeed + star.twinklePhase);
  return Math.min(1, star.baseAlpha * pulse);
}

export const STAR_PARALLAX_PX = 58;
export const STAR_POINTER_LERP = 0.11;
export const STAR_SCROLL_DRIFT = 0.045;