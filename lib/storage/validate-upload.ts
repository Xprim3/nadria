export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const MAX_PDF_BYTES = 15 * 1024 * 1024;

export type ValidatedImage = {
  bytes: Uint8Array;
  contentType: "image/jpeg" | "image/png" | "image/webp" | "image/avif";
  ext: "jpg" | "png" | "webp" | "avif";
};

export type ValidatedPdf = {
  bytes: Uint8Array;
  contentType: "application/pdf";
};

function readHeader(bytes: Uint8Array, length: number) {
  return bytes.subarray(0, Math.min(length, bytes.length));
}

function startsWith(bytes: Uint8Array, signature: number[]) {
  if (bytes.length < signature.length) return false;
  return signature.every((byte, index) => bytes[index] === byte);
}

function isAsciiPdf(bytes: Uint8Array) {
  if (bytes.length < 5) return false;
  return (
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d
  );
}

function isJpeg(bytes: Uint8Array) {
  return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
}

function isPng(bytes: Uint8Array) {
  return startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
}

function isWebp(bytes: Uint8Array) {
  if (bytes.length < 12) return false;
  const riff =
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46;
  const webp =
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50;
  return riff && webp;
}

function isAvif(bytes: Uint8Array) {
  if (bytes.length < 12) return false;
  const ftyp =
    bytes[4] === 0x66 &&
    bytes[5] === 0x74 &&
    bytes[6] === 0x79 &&
    bytes[7] === 0x70;
  if (!ftyp) return false;
  const brand = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
  return brand === "avif" || brand === "avis" || brand === "mif1";
}

function looksLikeSvgOrHtml(bytes: Uint8Array) {
  const sample = new TextDecoder("utf-8", { fatal: false })
    .decode(readHeader(bytes, 256))
    .trimStart()
    .toLowerCase();
  return (
    sample.startsWith("<!doctype html") ||
    sample.startsWith("<html") ||
    sample.startsWith("<svg") ||
    sample.includes("<script")
  );
}

export async function validateImageUpload(file: File): Promise<ValidatedImage> {
  if (!(file instanceof File) || file.size === 0) {
    throw new Error("Image file is required.");
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error("Image must be 10 MB or smaller.");
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (looksLikeSvgOrHtml(bytes)) {
    throw new Error("Unsupported image format.");
  }
  if (isJpeg(bytes)) {
    return { bytes, contentType: "image/jpeg", ext: "jpg" };
  }
  if (isPng(bytes)) {
    return { bytes, contentType: "image/png", ext: "png" };
  }
  if (isWebp(bytes)) {
    return { bytes, contentType: "image/webp", ext: "webp" };
  }
  if (isAvif(bytes)) {
    return { bytes, contentType: "image/avif", ext: "avif" };
  }
  throw new Error("Only JPEG, PNG, WebP, and AVIF images are allowed.");
}

export async function validatePdfUpload(file: File): Promise<ValidatedPdf> {
  if (!(file instanceof File) || file.size === 0) {
    throw new Error("PDF file is required.");
  }
  if (file.size > MAX_PDF_BYTES) {
    throw new Error("PDF must be 15 MB or smaller.");
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!isAsciiPdf(bytes)) {
    throw new Error("Invalid PDF file.");
  }
  return { bytes, contentType: "application/pdf" };
}