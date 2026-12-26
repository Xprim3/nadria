/** Static brand mark (Ristorante Pizzeria Adria round badge). PNG is square; clip to a circle in UI. */
export const BRAND_LOGO_SRC = "/images/brand-logo.png";

export const BRAND_LOGO_DIMENSION = 1181;

/** Hides the square black matte around the circular badge. */
export const brandLogoClipClass =
  "aspect-square shrink-0 overflow-hidden rounded-full object-cover object-center";

export const brandLogoSizeClass = {
  header:
    "h-10 w-10 min-[360px]:h-11 min-[360px]:w-11 sm:h-12 sm:w-12 lg:h-14 lg:w-14",
  drawer: "h-12 w-12 sm:h-14 sm:w-14",
  hero:
    "h-[4.25rem] w-[4.25rem] min-[360px]:h-[4.75rem] min-[360px]:w-[4.75rem] sm:h-24 sm:w-24 lg:h-[6.75rem] lg:w-[6.75rem]",
  footer: "h-16 w-16 sm:h-[4.5rem] sm:w-[4.5rem]",
} as const;

export const BRAND_HOME_LINK_LABEL = "Pizzeria Adria";