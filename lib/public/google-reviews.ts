import { normalizeHttpsUrlOrNull } from "@/lib/validate-https-url";

export const DEFAULT_GOOGLE_LISTING_URL =
  "https://maps.app.goo.gl/UwQNgqgPpVPTQFv68";

export const DEFAULT_GOOGLE_WRITE_REVIEW_URL =
  "https://search.google.com/local/writereview?placeid=ChIJlYNDRvR9lUcRTFJF24wyd8Q";

export const DEFAULT_GOOGLE_RATING = 4.8;
export const DEFAULT_GOOGLE_REVIEW_COUNT = 376;

export type GoogleReviewSettingsInput = {
  google_rating?: number | string | null;
  google_review_count?: number | string | null;
  google_listing_url?: string | null;
  google_write_review_url?: string | null;
  maps_url?: string | null;
};

export type ResolvedGoogleReviewSummary = {
  rating: number;
  ratingLabelDe: string;
  reviewCount: number;
  reviewCountLabelDe: string;
  listingUrl: string;
  writeReviewUrl: string;
};

export function isPostgresUndefinedColumn(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const code = (err as { code?: string }).code;
  if (code === "42703") return true;
  const message = String((err as { message?: string }).message ?? "");
  return message.includes("does not exist") && message.includes("column");
}

export function formatGermanRating(rating: number): string {
  const clamped = clampRating(rating);
  const fixed = clamped.toFixed(1).replace(".", ",");
  return fixed;
}

export function formatGoogleReviewCountLabelDe(count: number): string {
  const safe = Math.max(0, Math.floor(count));
  if (safe === 1) {
    return "1 Bewertung auf Google";
  }
  return `${safe.toLocaleString("de-DE")} Bewertungen auf Google`;
}

export function formatGoogleReviewBasisLabelDe(count: number): string {
  const safe = Math.max(0, Math.floor(count));
  if (safe === 1) {
    return "Basierend auf 1 Google-Bewertung";
  }
  return `Basierend auf ${safe.toLocaleString("de-DE")} Google-Bewertungen`;
}

/** Compact guest-count line for the centered reviews band. */
export function formatGoogleGuestRatedLineDe(count: number): string {
  const safe = Math.max(0, Math.floor(count));
  if (safe === 1) {
    return "Bewertet von 1 Gast auf Google";
  }
  return `Bewertet von ${safe.toLocaleString("de-DE")} Gästen auf Google`;
}

export function formatGoogleReviewAttributionDe(name: string): string {
  const trimmed = name.trim();
  return `${trimmed.toLocaleUpperCase("de-DE")} · GOOGLE-BEWERTUNG`;
}

export function formatGuestbookSharedCountLine(
  count: number,
  restaurantName: string,
): string {
  const safe = Math.max(0, Math.floor(count));
  const countLabel = safe.toLocaleString("de-DE");
  if (safe === 1) {
    return `1 Gast hat seine Erfahrung bei ${restaurantName} bereits auf Google geteilt.`;
  }
  return `${countLabel} Gäste haben ihre Erfahrung bei ${restaurantName} bereits auf Google geteilt.`;
}

export function formatReviewPanelFooterLine(input: {
  name: string;
  address_line: string | null;
  city: string | null;
}): string {
  const street = input.address_line?.trim() || "Koblenzer Str. 1F";
  const city = input.city?.trim() || "Trier";
  return `${input.name} · ${street}, ${city}`;
}

export function clampRating(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_GOOGLE_RATING;
  return Math.min(5, Math.max(0, value));
}

export function parseAdminGoogleRating(raw: string): number {
  const normalized = raw.trim().replace(",", ".");
  if (!normalized) {
    throw new Error("Google rating is required.");
  }
  const parsed = Number.parseFloat(normalized);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 5) {
    throw new Error("Google rating must be between 0 and 5.");
  }
  return Math.round(parsed * 10) / 10;
}

export function parseAdminGoogleReviewCount(raw: string): number {
  const trimmed = raw.trim().replace(/\./g, "").replace(/,/g, "");
  if (!trimmed) {
    throw new Error("Google review count is required.");
  }
  const parsed = Number.parseInt(trimmed, 10);
  if (!Number.isFinite(parsed) || parsed < 0) {
    throw new Error("Google review count must be a non-negative whole number.");
  }
  return parsed;
}

function mapsUrlUsableForListing(mapsUrl: string | null | undefined): string | null {
  const trimmed = mapsUrl?.trim();
  if (!trimmed) return null;
  if (trimmed.includes("google.com/maps/embed")) return null;
  return normalizeHttpsUrlOrNull(trimmed) ?? trimmed;
}

export function resolveGoogleListingUrl(
  settings: GoogleReviewSettingsInput,
): string {
  const explicit =
    normalizeHttpsUrlOrNull(settings.google_listing_url?.trim() ?? "") ??
    mapsUrlUsableForListing(settings.maps_url);
  return explicit ?? DEFAULT_GOOGLE_LISTING_URL;
}

export function resolveGoogleWriteReviewUrl(
  settings: GoogleReviewSettingsInput,
): string {
  const custom = normalizeHttpsUrlOrNull(
    settings.google_write_review_url?.trim() ?? "",
  );
  return custom ?? DEFAULT_GOOGLE_WRITE_REVIEW_URL;
}

export function resolveGoogleReviewSummary(
  settings: GoogleReviewSettingsInput,
): ResolvedGoogleReviewSummary {
  const ratingRaw = settings.google_rating;
  const countRaw = settings.google_review_count;

  const rating =
    ratingRaw === null || ratingRaw === undefined || ratingRaw === ""
      ? DEFAULT_GOOGLE_RATING
      : clampRating(Number(ratingRaw));

  const countParsed = Number(countRaw);
  const reviewCount =
    countRaw === null || countRaw === undefined || countRaw === ""
      ? DEFAULT_GOOGLE_REVIEW_COUNT
      : Number.isFinite(countParsed)
        ? Math.max(0, Math.floor(countParsed))
        : DEFAULT_GOOGLE_REVIEW_COUNT;

  const listingUrl = resolveGoogleListingUrl(settings);
  const writeReviewUrl = resolveGoogleWriteReviewUrl(settings);

  return {
    rating,
    ratingLabelDe: formatGermanRating(rating),
    reviewCount: Number.isFinite(reviewCount)
      ? reviewCount
      : DEFAULT_GOOGLE_REVIEW_COUNT,
    reviewCountLabelDe: formatGoogleReviewCountLabelDe(
      Number.isFinite(reviewCount) ? reviewCount : DEFAULT_GOOGLE_REVIEW_COUNT,
    ),
    listingUrl,
    writeReviewUrl,
  };
}

export function reviewsGridClassName(count: number): string {
  if (count <= 0) return "";
  if (count === 1) return "grid gap-4";
  if (count === 2) return "grid gap-4 sm:grid-cols-2";
  return "grid gap-4 sm:grid-cols-2 lg:grid-cols-3";
}