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

function bucketName() {
  return process.env.NEON_STORAGE_BUCKET?.trim() ?? "adria-images";
}

function stripTrailingSlash(value: string) {
  return value.replace(/\/+$/, "");
}

function isAbsoluteUrl(path: string) {
  return /^https?:\/\//i.test(path);
}

/** Public URL for an object key, or passthrough for legacy full URLs (e.g. Supabase). */
export function getObjectPublicUrl(path: string | null | undefined) {
  if (!path) return null;
  if (isAbsoluteUrl(path)) return path;

  const endpoint = process.env.AWS_ENDPOINT_URL_S3?.trim();
  if (!endpoint) return null;

  const clean = path.replace(/^\/+/, "");
  return `${stripTrailingSlash(endpoint)}/${bucketName()}/${clean}`;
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