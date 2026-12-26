import type { Sql } from "@/lib/db";
import { firstRow } from "@/lib/db";
import {
  type GoogleReviewSettingsInput,
  isPostgresUndefinedColumn,
  resolveGoogleReviewSummary,
  type ResolvedGoogleReviewSummary,
} from "@/lib/public/google-reviews";

type GoogleReviewSettingsRow = {
  google_rating: number | string | null;
  google_review_count: number | null;
  google_listing_url: string | null;
  google_write_review_url: string | null;
  maps_url: string | null;
};

async function queryGoogleReviewSettingsRow(
  sql: Sql,
  restaurantId: string,
): Promise<GoogleReviewSettingsInput | null> {
  try {
    const rows = await sql`
      select
        google_rating,
        google_review_count,
        google_listing_url,
        google_write_review_url,
        maps_url
      from restaurant
      where id = ${restaurantId}::uuid
      limit 1
    `;
    const row = firstRow<GoogleReviewSettingsRow>(rows);
    if (!row) return null;
    return {
      google_rating: row.google_rating,
      google_review_count: row.google_review_count,
      google_listing_url: row.google_listing_url,
      google_write_review_url: row.google_write_review_url,
      maps_url: row.maps_url,
    };
  } catch (err) {
    if (!isPostgresUndefinedColumn(err)) throw err;
    const rows = await sql`
      select maps_url
      from restaurant
      where id = ${restaurantId}::uuid
      limit 1
    `;
    const row = firstRow<{ maps_url: string | null }>(rows);
    return row ? { maps_url: row.maps_url } : null;
  }
}

export async function loadGoogleReviewSummary(
  sql: Sql,
  restaurantId: string,
  mapsUrl?: string | null,
): Promise<ResolvedGoogleReviewSummary> {
  const row = await queryGoogleReviewSettingsRow(sql, restaurantId);
  return resolveGoogleReviewSummary({
    ...(row ?? {}),
    maps_url: row?.maps_url ?? mapsUrl ?? null,
  });
}

export async function loadGoogleReviewSettingsInput(
  sql: Sql,
  restaurantId: string,
): Promise<GoogleReviewSettingsInput> {
  const row = await queryGoogleReviewSettingsRow(sql, restaurantId);
  return row ?? {};
}