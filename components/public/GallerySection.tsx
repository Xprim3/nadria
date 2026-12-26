"use client";

import Image from "@/components/AppImage";
import {
  luxuryEyebrowClass,
  luxuryWrapClass,
} from "@/components/public/luxury/styles";
import { cn } from "@/lib/cn";
import type { PublicSitePayload } from "@/lib/data/public-site";
import { useCallback, useEffect, useMemo, useState } from "react";

type GalleryItem = {
  id: string;
  imageUrl: string;
  caption: string | null;
  sortOrder: number;
  storagePath: string;
};

const MOSAIC_COL_CLASS = [
  "lg:col-span-7",
  "lg:col-span-5",
  "lg:col-span-5",
  "lg:col-span-7",
] as const;

function sortByOrder(a: GalleryItem, b: GalleryItem) {
  return a.sortOrder - b.sortOrder;
}

function partitionGallery(items: PublicSitePayload["gallery"]) {
  const withUrl: GalleryItem[] = items
    .filter(
      (item): item is typeof item & { imageUrl: string } =>
        Boolean(item.imageUrl),
    )
    .map((item) => ({
      id: item.id,
      imageUrl: item.imageUrl,
      caption: item.caption,
      sortOrder: item.sort_order,
      storagePath: item.storage_path,
    }));

  const nonHero = withUrl.filter(
    (item) => !item.storagePath.startsWith("hero/"),
  );

  if (nonHero.length === 0) {
    return null;
  }

  const staticSorted = nonHero
    .filter((item) => item.storagePath.startsWith("static/"))
    .sort(sortByOrder);

  const otherSorted = nonHero
    .filter((item) => !item.storagePath.startsWith("static/"))
    .sort(sortByOrder);

  if (staticSorted.length > 0) {
    return {
      mosaicItems: staticSorted.slice(0, 4),
      showcaseItems: otherSorted,
    };
  }

  return {
    mosaicItems: otherSorted.slice(0, 4),
    showcaseItems: otherSorted.slice(4),
  };
}

function GalleryLightbox({
  items,
  index,
  onClose,
  onIndexChange,
}: {
  items: GalleryItem[];
  index: number;
  onClose: () => void;
  onIndexChange: (next: number) => void;
}) {
  const item = items[index];
  const total = items.length;
  const hasPrev = total > 1;
  const hasNext = total > 1;

  const goPrev = useCallback(() => {
    onIndexChange((index - 1 + total) % total);
  }, [index, onIndexChange, total]);

  const goNext = useCallback(() => {
    onIndexChange((index + 1) % total);
  }, [index, onIndexChange, total]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key === "ArrowLeft" && hasPrev) {
        event.preventDefault();
        goPrev();
        return;
      }
      if (event.key === "ArrowRight" && hasNext) {
        event.preventDefault();
        goNext();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goNext, goPrev, hasNext, hasPrev, onClose]);

  if (!item) return null;

  const caption = item.caption?.trim();

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-luxury-dark/95 p-4 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Galerie Vollansicht"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <button
        type="button"
        onClick={onClose}
        className="absolute top-4 right-4 inline-flex h-11 w-11 items-center justify-center border border-luxury-cream/25 bg-luxury-dark/80 text-luxury-cream transition-colors hover:border-luxury-gold/50 hover:text-luxury-gold focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-luxury-bronze"
        aria-label="Schließen"
      >
        <span className="text-2xl leading-none" aria-hidden>
          ×
        </span>
      </button>

      {hasPrev ? (
        <button
          type="button"
          onClick={goPrev}
          className="absolute top-1/2 left-3 z-10 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center border border-luxury-cream/25 bg-luxury-dark/80 text-2xl text-luxury-cream transition-colors hover:border-luxury-gold/50 hover:text-luxury-gold focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-luxury-bronze sm:left-5"
          aria-label="Vorheriges Bild"
        >
          ‹
        </button>
      ) : null}

      {hasNext ? (
        <button
          type="button"
          onClick={goNext}
          className="absolute top-1/2 right-3 z-10 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center border border-luxury-cream/25 bg-luxury-dark/80 text-2xl text-luxury-cream transition-colors hover:border-luxury-gold/50 hover:text-luxury-gold focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-luxury-bronze sm:right-5"
          aria-label="Nächstes Bild"
        >
          ›
        </button>
      ) : null}

      <div className="flex max-h-[min(85vh,52rem)] w-full max-w-5xl flex-col items-center gap-4">
        <div className="relative h-[min(70vh,42rem)] w-full">
          <Image
            src={item.imageUrl}
            alt={caption || "Galerie"}
            fill
            className="object-contain"
            sizes="(min-width: 1024px) 64rem, 100vw"
            priority
          />
        </div>
        <div className="flex w-full max-w-3xl flex-col items-center gap-2 px-2 text-center">
          {caption ? (
            <p className="font-luxury-serif text-xl text-luxury-cream sm:text-2xl">
              {caption}
            </p>
          ) : null}
          <p className="font-luxury-sans text-sm tracking-[0.14em] text-luxury-cream/70 uppercase">
            {index + 1} / {total}
          </p>
        </div>
      </div>
    </div>
  );
}

function MosaicTile({
  item,
  index,
  onOpen,
}: {
  item: GalleryItem;
  index: number;
  onOpen: () => void;
}) {
  const caption = item.caption?.trim();
  const colClass = MOSAIC_COL_CLASS[index] ?? "lg:col-span-6";

  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(
        "group relative w-full overflow-hidden rounded-none bg-[#2c1d13] text-left focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-luxury-bronze",
        "h-[280px] min-[390px]:h-[300px] sm:h-[340px] lg:h-[480px]",
        colClass,
      )}
    >
      <Image
        src={item.imageUrl}
        alt={caption || "Galerie"}
        fill
        className="object-cover transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        sizes="(min-width: 1024px) 55vw, (min-width: 640px) 50vw, 100vw"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-luxury-dark/90 via-luxury-dark/25 to-transparent"
        aria-hidden
      />
      <div className="pointer-events-none absolute right-0 bottom-0 left-0 p-4 sm:p-5 lg:p-6">
        <p className="text-[11px] font-medium tracking-[0.2em] text-luxury-gold uppercase">
          Aus unserer Küche
        </p>
        {caption ? (
          <p className="mt-2 font-luxury-serif text-2xl leading-tight text-luxury-cream lg:text-3xl">
            {caption}
          </p>
        ) : null}
      </div>
    </button>
  );
}

function ShowcaseTile({
  item,
  onOpen,
}: {
  item: GalleryItem;
  onOpen: () => void;
}) {
  const caption = item.caption?.trim();

  return (
    <button
      type="button"
      onClick={onOpen}
      className="group relative aspect-[4/3] w-full overflow-hidden rounded-none bg-[#2c1d13] text-left focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-luxury-bronze"
    >
      <Image
        src={item.imageUrl}
        alt={caption || "Galerie"}
        fill
        className="object-cover transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-luxury-dark/85 via-luxury-dark/15 to-transparent"
        aria-hidden
      />
      {caption ? (
        <p className="pointer-events-none absolute right-0 bottom-0 left-0 p-3 font-luxury-serif text-base leading-snug text-luxury-cream sm:p-4 sm:text-lg">
          {caption}
        </p>
      ) : null}
    </button>
  );
}

export function GallerySection({
  items,
}: {
  items: PublicSitePayload["gallery"];
}) {
  const partitioned = useMemo(() => partitionGallery(items), [items]);
  const { mosaicItems, showcaseItems, lightboxItems } = useMemo(() => {
    if (!partitioned) {
      return {
        mosaicItems: [] as GalleryItem[],
        showcaseItems: [] as GalleryItem[],
        lightboxItems: [] as GalleryItem[],
      };
    }
    const mosaic = partitioned.mosaicItems;
    const showcase = partitioned.showcaseItems;
    return {
      mosaicItems: mosaic,
      showcaseItems: showcase,
      lightboxItems: [...mosaic, ...showcase],
    };
  }, [partitioned]);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  if (!partitioned) {
    return null;
  }

  const openAt = (globalIndex: number) => {
    setLightboxIndex(globalIndex);
  };

  return (
    <section
      id="gallery"
      className="scroll-mt-header overflow-hidden border-b border-luxury-bronze/30 bg-luxury-dark py-18 text-luxury-cream sm:py-24"
      aria-labelledby="gallery-title"
    >
      <div className={luxuryWrapClass}>
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
          <div className="min-w-0">
            <p className={cn(luxuryEyebrowClass, "mb-4 sm:mb-5")}>Galerie</p>
            <h2
              id="gallery-title"
              className="max-w-2xl font-luxury-serif text-section-gallery leading-[1.04] font-normal tracking-tight text-luxury-cream"
            >
              Ein Eindruck aus unserer{" "}
              <span className="font-luxury-display text-luxury-gold italic">
                Küche
              </span>
            </h2>
          </div>
          <p className="max-w-md font-luxury-sans text-sm leading-relaxed text-luxury-cream/75 sm:text-base">
            Frischer Teig, warme Teller, italienische Klassiker und Momente zum
            Teilen.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-3 sm:mt-12 sm:grid-cols-2 lg:mt-14 lg:grid-cols-12">
          {mosaicItems.map((item, index) => (
            <MosaicTile
              key={item.id}
              item={item}
              index={index}
              onOpen={() => openAt(index)}
            />
          ))}
        </div>
      </div>

      {showcaseItems.length > 0 ? (
        <div className={cn(luxuryWrapClass, "mt-12 sm:mt-14 lg:mt-16")}>
          <p className="mb-5 font-luxury-sans text-[0.6875rem] font-medium tracking-[0.28em] text-luxury-gold uppercase sm:mb-6">
            Weitere Spezialitäten
          </p>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
            {showcaseItems.map((item, index) => (
              <ShowcaseTile
                key={item.id}
                item={item}
                onOpen={() => openAt(mosaicItems.length + index)}
              />
            ))}
          </div>
        </div>
      ) : null}

      {lightboxIndex !== null ? (
        <GalleryLightbox
          items={lightboxItems}
          index={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onIndexChange={setLightboxIndex}
        />
      ) : null}
    </section>
  );
}