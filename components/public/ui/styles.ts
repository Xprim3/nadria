import { cn } from "@/lib/cn";

/** Eyebrow / kicker labels above section titles. */
export const eyebrowToneClass = {
  onDark: "text-amber-200",
  onDarkSubtle: "text-amber-100",
  onCream: "text-amber-800",
  onCreamMuted: "text-amber-900/75",
  onCreamDark: "text-red-800",
  onFooter: "text-amber-200",
  onDarkVisual: "text-amber-100",
} as const;

export const eyebrowTrackingClass = {
  visual: "tracking-eyebrow-visual",
  tight: "tracking-eyebrow-tight",
  quote: "tracking-eyebrow-quote",
  md: "tracking-eyebrow-md",
  default: "tracking-eyebrow",
  wide: "tracking-eyebrow-wide",
  feature: "tracking-eyebrow-feature",
  kicker: "tracking-kicker-sm",
} as const;

export function eyebrowClass(
  tone: keyof typeof eyebrowToneClass,
  tracking: keyof typeof eyebrowTrackingClass = "default",
  extra?: string,
) {
  return cn(
    "text-xs font-semibold uppercase",
    eyebrowToneClass[tone],
    eyebrowTrackingClass[tracking],
    extra,
  );
}

/** Section H2 scale variants (preserve prior optical sizes). */
export const sectionTitleSizeClass = {
  default: "text-section leading-[1.04]",
  story: "text-section-story leading-[1.05]",
  gallery: "text-section-gallery leading-[1.04]",
  reviews: "text-section-reviews leading-[1.01]",
  notice: "text-section-notice leading-[1.01]",
  promo: "text-promo",
} as const;

export function sectionTitleClass(
  size: keyof typeof sectionTitleSizeClass = "default",
  opts?: { inverse?: boolean; extra?: string },
) {
  return cn(
    "font-serif font-medium tracking-tight",
    sectionTitleSizeClass[size],
    opts?.inverse ? "text-white" : "text-stone-950",
    opts?.extra,
  );
}

export const subsectionTitleClass =
  "font-serif text-4xl font-medium leading-tight text-white sm:text-5xl";

export const sectionLeadClass =
  "text-base leading-relaxed text-stone-600 sm:text-lg";

export const sectionLeadOnDarkClass =
  "text-base leading-relaxed text-stone-200 sm:text-lg";

export const heroScriptClass = cn(
  "text-balance font-hero-script text-hero-script leading-[1.06] text-white/95",
  "drop-shadow-[0_3px_18px_rgba(0,0,0,0.35)] min-[400px]:leading-[1.08] sm:leading-[1.1]",
);

export const heroLeadClass = cn(
  "text-balance max-w-2xl px-0.5 font-serif text-hero-lead leading-[1.48] text-stone-100/95",
  "drop-shadow-[0_2px_14px_rgba(0,0,0,0.34)] min-[400px]:px-0 min-[400px]:tracking-wide sm:leading-normal sm:tracking-wide md:leading-[1.55] md:tracking-wider",
);

export const publicCtaBaseClass = cn(
  "inline-flex w-full touch-manipulation items-center justify-center rounded-full px-6 py-3.5 text-base font-semibold",
  "transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-100 sm:w-auto",
);

export const publicCtaWineClass = cn(
  publicCtaBaseClass,
  "bg-brand-wine text-white shadow-brand-cta hover:bg-brand-wine-hover",
);

export const publicCtaCreamClass = cn(
  publicCtaBaseClass,
  "bg-amber-100 text-red-950 shadow-cta-dark hover:bg-amber-200",
);

export const sectionSurfaceClass = {
  cream:
    "relative isolate scroll-mt-header overflow-hidden border-b border-stone-200/80 bg-public-cream-surface text-stone-950 py-18 sm:py-24",
  creamBorderAmber:
    "relative isolate scroll-mt-header overflow-hidden border-b border-amber-200/70 bg-public-cream-surface text-stone-950 py-18 sm:py-24",
  gallery:
    "scroll-mt-header overflow-hidden border-b border-amber-200/70 bg-public-cream-surface text-stone-950 py-18 sm:py-24",
  creamReviews:
    "relative isolate scroll-mt-header overflow-hidden border-b border-amber-200/70 bg-public-cream-surface text-stone-950 py-20 sm:py-24",
  story:
    "relative isolate scroll-mt-header overflow-hidden border-t border-stone-200/80 bg-public-cream-surface py-18 sm:py-24 lg:py-28",
  serviceDark:
    "relative isolate overflow-hidden bg-stone-950 py-18 text-white sm:py-24",
  serviceWineDeep:
    "relative isolate overflow-hidden bg-brand-wine-deep py-18 text-white sm:py-24",
  serviceWineBrown:
    "relative isolate overflow-hidden border-b border-stone-900/20 bg-brand-wine-brown py-18 text-white sm:py-24",
} as const;

export const sectionContainerClass = "mx-auto max-w-7xl px-4 sm:px-6 lg:px-8";

export const featuredSectionTitleClass =
  "font-serif text-3xl text-stone-900 sm:text-4xl";

export const headerBrandLeadClass = (onLight: boolean) =>
  cn(
    onLight ? "text-amber-900" : "text-white",
    "block max-w-prose font-serif text-[1.45rem] font-semibold leading-tight tracking-tight transition-colors duration-300",
    "min-[400px]:text-[1.7rem] sm:text-[1.9rem] md:text-[2rem] md:leading-tight lg:text-[1.6rem] lg:leading-none xl:text-[1.85rem] xl:max-w-none",
  );

export const headerBrandSubClass = (onLight: boolean) =>
  cn(
    onLight
      ? "text-amber-900/80 md:text-stone-600"
      : "text-amber-50/90 md:text-white/85",
    "mt-0.5 block max-w-prose font-serif text-[0.82rem] italic font-medium leading-snug tracking-[0.01em]",
    "min-[400px]:text-[0.9rem] sm:mt-1 sm:max-w-md sm:text-[0.98rem] md:mt-0.5 md:max-w-lg md:text-[0.9rem] md:leading-tight",
    "lg:max-w-xl lg:text-[0.78rem] lg:tracking-[0.02em] xl:text-[0.9rem] 2xl:text-[0.98rem]",
  );

export const headerNavLinkClass = (onLight: boolean) =>
  onLight
    ? "relative rounded-lg px-2.5 py-2 text-sm font-medium text-stone-600 transition-[color,transform] duration-200 ease-out after:absolute after:right-2.5 after:bottom-1.5 after:left-2.5 after:h-px after:origin-left after:scale-x-0 after:bg-amber-900 after:transition-transform after:duration-200 after:ease-out hover:text-amber-900 hover:after:scale-x-100 active:scale-[0.97] active:text-amber-950 xl:px-3 xl:after:right-3 xl:after:left-3 2xl:px-3.5 2xl:text-[0.95rem] 2xl:after:right-3.5 2xl:after:left-3.5"
    : "relative rounded-lg px-2.5 py-2 text-sm font-medium text-white/90 transition-[color,transform] duration-200 ease-out after:absolute after:right-2.5 after:bottom-1.5 after:left-2.5 after:h-px after:origin-left after:scale-x-0 after:bg-amber-100 after:transition-transform after:duration-200 after:ease-out hover:text-amber-100 hover:after:scale-x-100 active:scale-[0.97] active:text-amber-200 xl:px-3 xl:after:right-3 xl:after:left-3 2xl:px-3.5 2xl:text-[0.95rem] 2xl:after:right-3.5 2xl:after:left-3.5";

export const drawerBrandSubClass = cn(
  "mt-1.5 max-w-60 font-sans text-xs font-medium leading-snug uppercase text-amber-900/90",
  "tracking-nav-drawer sm:mt-2 sm:max-w-none sm:text-sm sm:leading-snug sm:tracking-nav-drawer-lg",
);