export const aboutPhotos = [
  {
    slot: 1,
    src: "/images/about4.jpeg",
    alt: "Sonnenterrasse",
    width: 1600,
    height: 1200,
  },
  {
    slot: 2,
    src: "/images/about1.jpeg",
    alt: "Gedeckte Tische am Fenster",
    width: 1600,
    height: 1200,
  },
  {
    slot: 3,
    src: "/images/about3.jpeg",
    alt: "Detail der gedeckten Tafel",
    width: 1200,
    height: 1600,
  },
] as const;

export function carouselPath(path: string) {
  return !path.startsWith("hero/") && !path.startsWith("story/");
}
export function aboutPhoto<T extends { storage_path: string }>(
  rows: readonly T[],
  slot: number,
) {
  return rows.find((row) => row.storage_path.startsWith(`story/${slot}/`));
}
export function carouselRows<
  T extends {
    storage_path: string;
    sort_order: number;
    caption: string | null;
    imageUrl: string | null;
  },
>(images: readonly T[]) {
  const seen = new Set<string>();
  return images
    .filter((i) => carouselPath(i.storage_path))
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((image) => {
      const key = image.caption?.trim().toLowerCase();
      const issue = !image.imageUrl
        ? "No image"
        : !key
          ? "Needs caption"
          : seen.has(key)
            ? "Duplicate caption"
            : null;
      if (!issue && key) seen.add(key);
      return { image, issue };
    });
}
