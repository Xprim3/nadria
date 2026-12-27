import { cn } from "@/lib/cn";

export const luxuryNav = [
  { href: "#about", label: "Über uns" },
  { href: "/bestellen", label: "Menü" },
  { href: "#teller", label: "Teller" },
  { href: "#reviews", label: "Bewertungen" },
  { href: "#contact", label: "Kontakt" },
] as const;

export const luxuryWrapClass =
  "mx-auto w-full max-w-[min(1320px,calc(100%-2.5rem))] sm:max-w-[min(1320px,calc(100%-5rem))] lg:max-w-[min(1320px,calc(100%-7.5rem))]";

export const luxuryBrandLeadClass = (onLight: boolean) =>
  cn(
    "block font-luxury-serif text-[1.5rem] font-normal uppercase leading-none tracking-[0.14em] transition-colors duration-300 min-[360px]:text-[1.75rem] min-[400px]:tracking-[0.16em] sm:text-[2.125rem] lg:text-[2.375rem]",
    onLight ? "text-luxury-gold" : "text-luxury-gold",
  );

export const luxuryBrandSubClass = (onLight: boolean) =>
  cn(
    "mt-1 block font-luxury-sans text-[0.4375rem] font-normal uppercase leading-tight tracking-[0.22em] transition-colors duration-300 min-[360px]:mt-1.5 min-[360px]:text-[0.5rem] min-[400px]:text-[0.5625rem] min-[400px]:tracking-[0.25em]",
    onLight ? "text-luxury-cream" : "text-luxury-cream",
  );

/** Nav link typography without `display` so responsive show/hide utilities cannot conflict. */
export const luxuryNavLinkClass = (onLight: boolean) =>
  cn(
    "min-h-11 items-center px-0 py-3 font-luxury-sans text-[0.8125rem] font-medium uppercase tracking-[0.08em] transition-colors duration-200",
    onLight
      ? "text-luxury-cream/90 hover:text-luxury-gold"
      : "text-luxury-cream/90 hover:text-luxury-gold",
  );

export const luxuryPhoneLinkClass = (onLight: boolean) =>
  cn(
    luxuryNavLinkClass(onLight),
    "hidden normal-case tracking-[0.04em] xl:inline-flex",
  );

/** Shared button chrome without size/padding/type scale (avoid `cn()` + Tailwind order conflicts). */
export const luxuryBtnCore = cn(
  "inline-flex touch-manipulation items-center justify-center gap-3.5 border font-luxury-sans font-medium transition-colors duration-200",
  "focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-luxury-bronze",
  "motion-reduce:transition-none",
);

export const luxuryBtnGoldSurface = cn(
  "border-luxury-gold-fill bg-luxury-gold-fill text-luxury-dark hover:border-[#efd3a5] hover:bg-[#efd3a5]",
);

export const luxuryBtnOutlineSurface = cn(
  "border-luxury-cream/80 bg-[rgba(25,15,9,0.28)] text-luxury-cream hover:border-luxury-cream hover:bg-luxury-cream hover:text-luxury-dark",
);

export const luxuryBtnGoldClass = cn(
  luxuryBtnCore,
  luxuryBtnGoldSurface,
  "min-h-[46px] rounded-full px-5 py-2.5 text-[0.8125rem] uppercase tracking-[0.12em]",
);

/** Compact header CTA: stays on one line from 320px without crowding the menu control. */
export const luxuryHeaderOrderBtnClass = cn(
  luxuryBtnCore,
  luxuryBtnGoldSurface,
  "min-h-11 shrink-0 rounded-full whitespace-nowrap px-2.5 py-2 text-[0.6875rem] uppercase tracking-[0.1em] min-[360px]:px-3 min-[360px]:text-xs sm:min-h-[2.875rem] sm:px-5 sm:text-[0.8125rem]",
);

export const luxuryBtnOutlineClass = cn(
  luxuryBtnCore,
  luxuryBtnOutlineSurface,
  "min-h-[46px] rounded-full px-5 py-2.5 text-[0.8125rem] uppercase tracking-[0.12em]",
);

/** Hero primary CTA (`Online bestellen`): full width stacked on mobile. */
export const luxuryHeroGoldBtnClass = cn(
  luxuryBtnCore,
  luxuryBtnGoldSurface,
  "min-h-[3.125rem] rounded-full px-7 py-2.5 text-[0.8125rem] uppercase tracking-[0.12em] max-sm:w-full sm:min-h-[3.375rem]",
);

/** Hero outline CTA (`Tisch reservieren`): full width stacked on mobile. */
export const luxuryHeroOutlineBtnClass = cn(
  luxuryBtnCore,
  luxuryBtnOutlineSurface,
  "min-h-[3.125rem] rounded-full px-7 py-2.5 text-[0.8125rem] uppercase tracking-[0.12em] max-sm:w-full sm:min-h-[3.375rem]",
);

export const luxuryEyebrowClass = cn(
  "flex max-w-full items-center gap-2.5 font-luxury-sans text-[0.625rem] font-medium uppercase tracking-[0.2em] text-luxury-gold drop-shadow-[0_1px_3px_rgba(12,8,5,0.88)] min-[360px]:gap-3 min-[360px]:text-[0.6875rem] min-[360px]:tracking-[0.24em] sm:gap-5 sm:text-[0.8125rem]",
  "before:h-px before:w-5 before:shrink-0 before:bg-luxury-gold/90 min-[360px]:before:w-7 after:hidden after:h-px after:w-12 after:shrink-0 after:bg-luxury-gold/90 sm:after:block",
);

export const luxuryHeroH1Class = cn(
  "w-full max-w-full text-balance font-luxury-serif text-[clamp(2.125rem,10.5vw,7.75rem)] font-normal uppercase leading-[1.02] tracking-[0.01em] text-luxury-cream sm:leading-[0.98] sm:tracking-[0.015em]",
);

export const luxuryHeroItalicClass = cn(
  "mt-1.5 mb-1.5 block font-luxury-display text-[1.12em] italic normal-case leading-[0.95] tracking-[-0.015em] text-luxury-gold sm:my-2",
);

export const luxuryHeroLeadClass = cn(
  "max-w-[36.875rem] text-pretty font-luxury-sans text-[0.9375rem] leading-relaxed text-luxury-cream min-[360px]:text-base sm:text-lg",
);