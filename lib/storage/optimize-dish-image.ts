import sharp from "sharp";

const MAX_EDGE = 1200;
const WEBP_QUALITY = 82;

/** Resize within bounds, auto-rotate from EXIF, output WebP for menu dish photos. */
export async function optimizeDishImage(bytes: Uint8Array): Promise<Uint8Array> {
  const output = await sharp(Buffer.from(bytes))
    .rotate()
    .resize(MAX_EDGE, MAX_EDGE, {
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: WEBP_QUALITY })
    .toBuffer();
  return new Uint8Array(output);
}