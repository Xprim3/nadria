import { revalidateTag, unstable_cache } from "next/cache";

/** Shared tag for Neon-backed public restaurant content (menu, hours, gallery, etc.). */
export const PUBLIC_CONTENT_CACHE_TAG = "public-content";

export function revalidatePublicContentCache() {
  revalidateTag(PUBLIC_CONTENT_CACHE_TAG, "max");
}

/** Thrown by cache-backed loaders on DB/config failures (not cached by `unstable_cache`). */
export class PublicContentLoadError extends Error {
  constructor(
    message = "Public content database load failed",
    options?: { cause?: unknown },
  ) {
    super(message);
    this.name = "PublicContentLoadError";
    if (options?.cause !== undefined) {
      this.cause = options.cause;
    }
  }
}

export function createPublicContentCache<T extends () => Promise<unknown>>(
  fn: T,
  keyParts: string[],
): T {
  return unstable_cache(fn, keyParts, {
    tags: [PUBLIC_CONTENT_CACHE_TAG],
  }) as T;
}