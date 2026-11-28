const MENU_PDFS = {
  dineIn: {
    path: "pdfs/dine-in-menu.pdf",
    fallback: "/menus/dine-in-menu.pdf",
  },
  delivery: {
    path: "pdfs/delivery-menu.pdf",
    fallback: "/menus/delivery-menu.pdf",
  },
} as const;

const DEFAULT_BUCKET = "adria-images";

function bucketName() {
  return process.env.NEON_STORAGE_BUCKET?.trim() || DEFAULT_BUCKET;
}

function stripTrailingSlash(value: string) {
  return value.replace(/\/+$/, "");
}

function isAbsoluteUrl(path: string) {
  return /^https?:\/\//i.test(path);
}

/** Map legacy Supabase public URLs to the object key stored in Postgres. */
export function normalizeStorageKey(path: string): string {
  const trimmed = path.trim();
  if (!isAbsoluteUrl(trimmed)) {
    return trimmed.replace(/^\/+/, "");
  }

  try {
    const url = new URL(trimmed);
    const supabaseMatch = url.pathname.match(
      /\/storage\/v1\/object\/public\/(?:menu|gallery)\/(.+)$/i,
    );
    if (supabaseMatch?.[1]) {
      return decodeURIComponent(supabaseMatch[1]);
    }

    const bucket = bucketName();
    const neonPathMatch = url.pathname.match(
      new RegExp(`/${bucket.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}/(.+)$`, "i"),
    );
    if (neonPathMatch?.[1]) {
      return decodeURIComponent(neonPathMatch[1]);
    }
  } catch {
    return trimmed;
  }

  return trimmed;
}

/**
 * Public object URL: `${AWS_ENDPOINT_URL_S3}/${bucket}/${key}`.
 * Keys match DB `storage_path` / `image_path` exactly (no legacy bucket prefix).
 */
export function getObjectPublicUrl(path: string | null | undefined) {
  if (!path) return null;

  const endpoint = process.env.AWS_ENDPOINT_URL_S3?.trim();
  if (!endpoint) {
    return isAbsoluteUrl(path) ? path : null;
  }

  const key = normalizeStorageKey(path);
  if (isAbsoluteUrl(key)) return key;

  return `${stripTrailingSlash(endpoint)}/${bucketName()}/${key}`;
}

export function getMenuImageUrl(path: string | null | undefined) {
  return getObjectPublicUrl(path);
}

export function getGalleryImageUrl(path: string | null | undefined) {
  return getObjectPublicUrl(path);
}

export function getMenuPdfUrl(kind: keyof typeof MENU_PDFS) {
  return (
    getObjectPublicUrl(MENU_PDFS[kind].path) ?? MENU_PDFS[kind].fallback
  );
}

export function getMenuPdfPath(kind: keyof typeof MENU_PDFS) {
  return MENU_PDFS[kind].path;
}

export function storageRemoteHostname(): string | null {
  const endpoint = process.env.AWS_ENDPOINT_URL_S3?.trim();
  if (!endpoint) return null;
  try {
    return new URL(endpoint).hostname;
  } catch {
    return null;
  }
}

export const NEON_STORAGE_REMOTE_HOST_PATTERN =
  "**.storage.c-10.eu-central-1.aws.neon.tech";