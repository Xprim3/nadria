import { cn } from "@/lib/cn";

export const luxuryNav = [
  { href: "#about", label: "Über uns" },
  { href: "/bestellen", label: "Menü" },
  { href: "#featured", label: "Unsere Küche" },
  { href: "#gallery", label: "Atmosphäre" },
  { href: "#reviews", label: "Bewertungen" },
  { href: "#contact", label: "Kontakt" },
] as const;

export const luxuryWrapClass =
  "mx-auto w-full max-w-[min(1320px,calc(100%-2.5rem))] sm:max-w-[min(1320px,calc(100%-5rem))] lg:max-w-[min(1320px,calc(100%-7.5rem))]";

export const luxuryBrandLeadClass = (onLight: boolean) =>
  cn(
    "block font-luxury-serif text-[1.875rem] font-normal uppercase leading-none tracking-[0.16em] transition-colors duration-300 sm:text-[2.375rem]",
    onLight ? "text-luxury-gold" : "text-luxury-gold",
  );

export const luxuryBrandSubClass = (onLight: boolean) =>
  cn(
    "mt-1.5 block font-luxury-sans text-[0.5rem] font-normal uppercase leading-none tracking-[0.25em] transition-colors duration-300 min-[400px]:text-[0.5625rem]",
    onLight ? "text-luxury-cream" : "text-luxury-cream",
  );

export const luxuryNavLinkClass = (onLight: boolean) =>
  cn(
    "inline-flex min-h-11 items-center px-0 py-3 font-luxury-sans text-[0.8125rem] font-medium uppercase tracking-[0.08em] transition-colors duration-200",
    onLight
      ? "text-luxury-cream/90 hover:text-luxury-gold"
      : "text-luxury-cream/90 hover:text-luxury-gold",
  );

export const luxuryBtnBase = cn(
  "inline-flex min-h-[46px] items-center justify-center gap-3.5 border px-5 py-2.5 font-luxury-sans text-[0.8125rem] font-medium tracking-[0.06em] transition-colors duration-200",
  "focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-luxury-bronze",
  "motion-reduce:transition-none",
);

export const luxuryBtnGoldClass = cn(
  luxuryBtnBase,
  "border-luxury-gold-fill bg-luxury-gold-fill text-luxury-dark hover:border-[#efd3a5] hover:bg-[#efd3a5]",
);

export const luxuryBtnOutlineClass = cn(
  luxuryBtnBase,
  "border-luxury-cream/80 bg-[rgba(25,15,9,0.28)] text-luxury-cream hover:border-luxury-cream hover:bg-luxury-cream hover:text-luxury-dark",
);

export const luxuryEyebrowClass = cn(
  "flex items-center gap-3 font-luxury-sans text-[0.6875rem] font-medium uppercase tracking-[0.24em] text-luxury-bronze sm:gap-5 sm:text-[0.8125rem]",
  "before:h-px before:w-7 before:shrink-0 before:bg-luxury-gold after:hidden after:h-px after:w-12 after:shrink-0 after:bg-luxury-gold sm:after:block",
);

export const luxuryHeroH1Class = cn(
  "text-balance font-luxury-serif text-[clamp(3.4375rem,8.1vw,7.75rem)] font-normal uppercase leading-[0.98] tracking-[0.015em] text-luxury-cream",
);

export const luxuryHeroItalicClass = cn(
  "mt-2 block font-luxury-display italic text-[1.12em] normal-case leading-[0.95] tracking-[-0.015em] text-luxury-gold",
);

export const luxuryHeroLeadClass = cn(
  "max-w-[36.875rem] text-pretty font-luxury-sans text-base leading-relaxed text-luxury-cream sm:text-lg",
);