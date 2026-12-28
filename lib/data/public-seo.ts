import {
  PublicContentLoadError,
  createPublicContentCache,
} from "@/lib/data/public-content-cache";
import { firstRow, getSql } from "@/lib/db";

type SeoRow = { name: string; tagline: string | null };

async function loadPublicSeoUncached() {
  const sql = getSql();
  if (!sql) {
    throw new PublicContentLoadError("DATABASE_URL is not configured.");
  }

  try {
    const rows = await sql`
      select name, tagline
      from restaurant
      limit 1
    `;
    const data = firstRow<SeoRow>(rows);
    if (!data) return null;
    return data;
  } catch (error) {
    throw new PublicContentLoadError(undefined, { cause: error });
  }
}

const loadPublicSeoCached = createPublicContentCache(
  loadPublicSeoUncached,
  ["loadPublicSeo"],
);

export async function loadPublicSeo() {
  try {
    return await loadPublicSeoCached();
  } catch {
    return null;
  }
}