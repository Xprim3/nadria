export type EditorialPhoto = {
  src: string;
  alt: string;
  caption?: string | null;
};

export type GalleryPhotoSource = {
  imageUrl: string | null;
  caption: string | null;
};

const LOCAL_EDITORIAL_FALLBACKS: EditorialPhoto[] = [
  {
    src: "/images/about5.jpeg",
    alt: "Gemütlicher Gastraum in der Pizzeria Adria in Trier-Quint",
  },
  {
    src: "/images/about6.jpeg",
    alt: "Italienische Gerichte und warmes Licht in der Pizzeria Adria",
  },
  {
    src: "/images/about7.jpeg",
    alt: "Gäste genießen den Abend in der Pizzeria Adria",
  },
];

function galleryPhoto(
  item: GalleryPhotoSource,
  fallbackAlt: string,
): EditorialPhoto | null {
  const src = item.imageUrl?.trim();
  if (!src) return null;
  const caption = item.caption?.trim();
  return {
    src,
    alt: caption || fallbackAlt,
    caption: caption || null,
  };
}

/** Picks verified homepage photos for the reviews editorial column. */
export function selectReviewsEditorialPhotos(
  gallery: GalleryPhotoSource[],
  aboutImageUrl: string | null | undefined,
  aboutDetailImageUrl: string | null | undefined,
): { primary: EditorialPhoto; secondary: EditorialPhoto | null } {
  const fromGallery = gallery
    .map((item) =>
      galleryPhoto(item, "Impression aus der Pizzeria Adria in Trier-Quint"),
    )
    .filter((item): item is EditorialPhoto => item !== null);

  const aboutMain = aboutImageUrl?.trim()
    ? {
        src: aboutImageUrl.trim(),
        alt: "Pizzeria Adria in Trier-Quint",
        caption: null,
      }
    : null;
  const aboutDetail = aboutDetailImageUrl?.trim()
    ? {
        src: aboutDetailImageUrl.trim(),
        alt: "Detail aus Küche und Service der Pizzeria Adria",
        caption: null,
      }
    : null;

  const primary =
    fromGallery[1] ??
    fromGallery[0] ??
    aboutMain ??
    LOCAL_EDITORIAL_FALLBACKS[0];

  const used = new Set([primary.src]);
  const secondaryCandidate =
    fromGallery.find((item) => !used.has(item.src)) ??
    (aboutDetail && !used.has(aboutDetail.src) ? aboutDetail : null) ??
    LOCAL_EDITORIAL_FALLBACKS.find((item) => !used.has(item.src)) ??
    null;

  return { primary, secondary: secondaryCandidate };
}