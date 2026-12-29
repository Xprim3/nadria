import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/seo";
import { publicPages } from "@/lib/seo/public-pages";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = getSiteUrl();
  return Object.keys(publicPages).map(path => ({ url: new URL(path, base).href }));
}
