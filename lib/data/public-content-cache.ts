import { revalidateTag } from "next/cache";

/** Shared tag for Neon-backed public restaurant content (menu, hours, gallery, etc.). */
export const PUBLIC_CONTENT_CACHE_TAG = "public-content";

export function revalidatePublicContentCache() {
  revalidateTag(PUBLIC_CONTENT_CACHE_TAG, "max");
}