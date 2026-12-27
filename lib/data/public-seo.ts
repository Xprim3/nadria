import { PUBLIC_CONTENT_CACHE_TAG } from "@/lib/data/public-content-cache";
import { firstRow, getSql } from "@/lib/db";
import { unstable_cache } from "next/cache";

type SeoRow = { name: string; tagline: string | null };

async function loadPublicSeoUncached() {
  try {
    const sql = getSql();
    if (!sql) return null;
    const rows = await sql`
      select name, tagline
      from restaurant
      limit 1
    `;
    const data = firstRow<SeoRow>(rows);
    if (!data) return null;
    return data;
  } catch {
    return null;
  }
}

const loadPublicSeoCached = unstable_cache(
  loadPublicSeoUncached,
  ["loadPublicSeo"],
  { tags: [PUBLIC_CONTENT_CACHE_TAG] },
);

export async function loadPublicSeo() {
  return loadPublicSeoCached();
}