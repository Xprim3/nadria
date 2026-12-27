export type Star = {
  x: number;
  y: number;
  radius: number;
  baseAlpha: number;
  twinkleSpeed: number;
  twinklePhase: number;
  parallax: number;
  color: "cream" | "gold" | "warm";
};

export const STAR_COLORS = {
  cream: "rgba(255, 247, 235, ",
  gold: "rgba(232, 197, 142, ",
  warm: "rgba(216, 173, 112, ",
} as const;

export function starCountForWidth(width: number) {
  if (width < 640) return 48;
  if (width < 1024) return 88;
  return 132;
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
    const colorRoll = rand();
    const color: Star["color"] =
      colorRoll > 0.62 ? "gold" : colorRoll > 0.28 ? "cream" : "warm";
    stars.push({
      x: rand() * width,
      y: rand() * height,
      radius: rand() < 0.12 ? 1.35 : rand() < 0.45 ? 1 : 0.65,
      baseAlpha: 0.32 + rand() * 0.58,
      twinkleSpeed: 0.35 + rand() * 1.4,
      twinklePhase: rand() * Math.PI * 2,
      parallax: 0.15 + rand() * 0.85,
      color,
    });
  }
  return stars;
}

export function starAlpha(star: Star, timeMs: number, reducedMotion: boolean) {
  if (reducedMotion) return star.baseAlpha;
  const pulse =
    0.55 + 0.45 * Math.sin(timeMs * 0.001 * star.twinkleSpeed + star.twinklePhase);
  return star.baseAlpha * pulse;
}