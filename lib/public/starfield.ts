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
  gold: "rgba(232, 197, 142, ",
} as const;

/** Qissa-like density cap. */
export function starCountForViewport(width: number, height: number) {
  return Math.min(180, Math.floor((width * height) / 9000));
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
      radius: 0.3 + rand() * 1.1,
      baseAlpha: 0.48 + rand() * 0.46,
      twinkleSpeed: 0.28 + rand() * 0.95,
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
    0.58 + 0.42 * Math.sin(timeMs * 0.001 * star.twinkleSpeed + star.twinklePhase);
  return star.baseAlpha * pulse;
}

export const STAR_PARALLAX_PX = 26;
export const STAR_POINTER_LERP = 0.075;
export const STAR_SCROLL_DRIFT = 0.035;