import { firstRow, getSql } from "@/lib/db";

type SeoRow = { name: string; tagline: string | null };

export async function loadPublicSeo() {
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