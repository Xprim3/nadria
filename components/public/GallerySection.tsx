"use client";

import Image from "@/components/AppImage";
import {
  luxuryEyebrowClass,
  luxuryWrapClass,
} from "@/components/public/luxury/styles";
import { cn } from "@/lib/cn";
import type { PublicSitePayload } from "@/lib/data/public-site";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { createPortal } from "react-dom";

type GalleryItem = {
  id: string;
  imageUrl: string;
  caption: string | null;
  sortOrder: number;
  storagePath: string;
};

function sortByOrder(a: GalleryItem, b: GalleryItem) {
  return a.sortOrder - b.sortOrder;
}

function orderGalleryItems(items: PublicSitePayload["gallery"]): GalleryItem[] | null {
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

  const sliderSorted = nonHero
    .filter((item) => !item.storagePath.startsWith("static/"))
    .sort(sortByOrder);

  return [...staticSorted, ...sliderSorted];
}

function formatCounter(index: number, total: number) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(index + 1)} / ${pad(total)}`;
}

function scrollTrackToIndex(track: HTMLElement, index: number) {
  const slide = track.children[index] as HTMLElement | undefined;
  if (!slide) return;
  const targetLeft =
    slide.offsetLeft - (track.clientWidth - slide.offsetWidth) / 2;
  track.scrollTo({
    left: Math.max(0, targetLeft),
    behavior: "smooth",
  });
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
  const touchStartX = useRef<number | null>(null);

  const goPrev = useCallback(() => {
    if (total < 2) return;
    onIndexChange((index - 1 + total) % total);
  }, [index, onIndexChange, total]);

  const goNext = useCallback(() => {
    if (total < 2) return;
    onIndexChange((index + 1) % total);
  }, [index, onIndexChange, total]);

  useEffect(() => {
    const scrollY = window.scrollY;
    const html = document.documentElement;
    const body = document.body;
    const prev = {
      htmlOverflow: html.style.overflow,
      htmlOverscroll: html.style.overscrollBehavior,
      bodyPosition: body.style.position,
      bodyTop: body.style.top,
      bodyLeft: body.style.left,
      bodyRight: body.style.right,
      bodyWidth: body.style.width,
      bodyOverflow: body.style.overflow,
    };

    html.style.overflow = "hidden";
    html.style.overscrollBehavior = "none";
    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.left = "0";
    body.style.right = "0";
    body.style.width = "100%";
    body.style.overflow = "hidden";

    return () => {
      html.style.overflow = prev.htmlOverflow;
      html.style.overscrollBehavior = prev.htmlOverscroll;
      body.style.position = prev.bodyPosition;
      body.style.top = prev.bodyTop;
      body.style.left = prev.bodyLeft;
      body.style.right = prev.bodyRight;
      body.style.width = prev.bodyWidth;
      body.style.overflow = prev.bodyOverflow;
      window.scrollTo({ top: scrollY, behavior: "instant" as ScrollBehavior });
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        goPrev();
        return;
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        goNext();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goNext, goPrev, onClose]);

  if (!item) return null;

  const caption = item.caption?.trim();

  return (
    <div
      className="fixed inset-0 z-[100] flex h-dvh items-center justify-center overscroll-contain touch-none bg-luxury-dark/95 p-4 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Galerie Vollansicht"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      onTouchStart={(event) => {
        touchStartX.current = event.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(event) => {
        const startX = touchStartX.current;
        touchStartX.current = null;
        if (startX === null || total < 2) return;
        const endX = event.changedTouches[0]?.clientX ?? startX;
        const delta = startX - endX;
        if (delta > 50) goNext();
        else if (delta < -50) goPrev();
      }}
    >
      <button
        type="button"
        onClick={onClose}
        className="absolute top-[max(1rem,env(safe-area-inset-top))] right-4 inline-flex h-11 w-11 items-center justify-center border border-luxury-cream/25 bg-luxury-dark/80 text-luxury-cream transition-colors hover:border-luxury-gold/50 hover:text-luxury-gold focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-luxury-bronze"
        aria-label="Schließen"
      >
        <span className="text-2xl leading-none" aria-hidden>
          ×
        </span>
      </button>

      {total > 1 ? (
        <button
          type="button"
          onClick={goPrev}
          className="absolute top-1/2 left-3 z-10 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center border border-luxury-cream/25 bg-luxury-dark/80 text-2xl text-luxury-cream transition-colors hover:border-luxury-gold/50 hover:text-luxury-gold focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-luxury-bronze sm:left-5"
          aria-label="Vorheriges Bild"
        >
          ‹
        </button>
      ) : null}

      {total > 1 ? (
        <button
          type="button"
          onClick={goNext}
          className="absolute top-1/2 right-3 z-10 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center border border-luxury-cream/25 bg-luxury-dark/80 text-2xl text-luxury-cream transition-colors hover:border-luxury-gold/50 hover:text-luxury-gold focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-luxury-bronze sm:right-5"
          aria-label="Nächstes Bild"
        >
          ›
        </button>
      ) : null}

      <div className="flex max-h-[min(85dvh,52rem)] w-full max-w-5xl flex-col items-center gap-4">
        <div className="relative h-[min(70dvh,42rem)] w-full">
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

function useIsClient() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

export function GallerySection({
  items,
}: {
  items: PublicSitePayload["gallery"];
}) {
  const displayItems = useMemo(() => orderGalleryItems(items), [items]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const isClient = useIsClient();

  const trackRef = useRef<HTMLDivElement>(null);
  const thumbStripRef = useRef<HTMLDivElement>(null);
  const thumbRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const slidePointerRef = useRef({ x: 0, y: 0, dragging: false });

  const total = displayItems?.length ?? 0;
  const currentIndex =
    total > 0 ? ((activeIndex % total) + total) % total : 0;

  useEffect(() => {
    const track = trackRef.current;
    if (!track || !displayItems || displayItems.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        let best: { index: number; ratio: number } | null = null;
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const idx = Number((entry.target as HTMLElement).dataset.slideIndex);
          if (Number.isNaN(idx)) continue;
          if (!best || entry.intersectionRatio > best.ratio) {
            best = { index: idx, ratio: entry.intersectionRatio };
          }
        }
        if (best && best.ratio >= 0.45) {
          setActiveIndex(() => best.index);
        }
      },
      { root: track, threshold: [0.45, 0.55, 0.65, 0.75] },
    );

    Array.from(track.children).forEach((child) => observer.observe(child));
    return () => observer.disconnect();
  }, [displayItems]);

  useEffect(() => {
    const strip = thumbStripRef.current;
    const thumb = thumbRefs.current[currentIndex];
    if (!strip || !thumb) return;
    const targetLeft =
      thumb.offsetLeft - (strip.clientWidth - thumb.offsetWidth) / 2;
    strip.scrollTo({
      left: Math.max(0, targetLeft),
      behavior: "smooth",
    });
  }, [currentIndex]);

  if (!displayItems) {
    return null;
  }

  const activeItem = displayItems[currentIndex];
  const activeCaption = activeItem?.caption?.trim();

  const goToSlide = (index: number) => {
    const track = trackRef.current;
    if (!track) return;
    scrollTrackToIndex(track, index);
    setActiveIndex(index);
  };

  const showPrev = () => {
    goToSlide((currentIndex - 1 + total) % total);
  };

  const showNext = () => {
    goToSlide((currentIndex + 1) % total);
  };

  const openLightboxAt = (index: number) => {
    setLightboxIndex(index);
  };

  const onSlidePointerDown = (event: ReactPointerEvent) => {
    slidePointerRef.current = {
      x: event.clientX,
      y: event.clientY,
      dragging: false,
    };
  };

  const onSlidePointerMove = (event: ReactPointerEvent) => {
    const ref = slidePointerRef.current;
    if (
      Math.abs(event.clientX - ref.x) > 10 ||
      Math.abs(event.clientY - ref.y) > 10
    ) {
      ref.dragging = true;
    }
  };

  const onSlideClick = (index: number) => {
    if (slidePointerRef.current.dragging) return;
    openLightboxAt(index);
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

        <div className="mt-10 sm:mt-12 lg:mt-14">
          <div
            ref={trackRef}
            className={cn(
              "flex snap-x snap-mandatory scroll-smooth gap-3 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
              "max-sm:-mx-[max(0px,calc((100vw-100%)/2))] max-sm:px-[max(0px,calc((100vw-100%)/2))]",
              "sm:gap-0",
            )}
          >
            {displayItems.map((item, index) => {
              const caption = item.caption?.trim();
              return (
                <div
                  key={item.id}
                  data-slide-index={index}
                  className={cn(
                    "relative shrink-0 snap-center overflow-hidden rounded-none bg-[#2c1d13]",
                    "w-[86vw] basis-[86%] max-sm:min-w-0",
                    "sm:w-full sm:basis-full sm:shrink-0",
                    "aspect-[4/3] sm:aspect-[16/9] sm:h-[460px] sm:max-h-none lg:h-[540px]",
                  )}
                >
                  <button
                    type="button"
                    className="group relative block h-full w-full text-left focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-luxury-bronze"
                    aria-label={
                      caption
                        ? `${caption}, Vollbild öffnen`
                        : "Galeriebild, Vollbild öffnen"
                    }
                    onPointerDown={onSlidePointerDown}
                    onPointerMove={onSlidePointerMove}
                    onClick={() => onSlideClick(index)}
                  >
                    <Image
                      src={item.imageUrl}
                      alt={caption || "Galerie"}
                      fill
                      className="object-cover motion-reduce:transition-none md:transition-transform md:duration-700 md:ease-out [@media(hover:hover)]:md:group-hover:scale-[1.03]"
                      sizes="(min-width: 1024px) 80rem, (min-width: 640px) 100vw, 86vw"
                      priority={index < 2}
                    />
                    <div
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-luxury-dark/90 via-luxury-dark/25 to-transparent"
                      aria-hidden
                    />
                    <div className="pointer-events-none absolute right-0 bottom-0 left-0 p-4 sm:p-6">
                      <p className="font-luxury-sans text-[0.625rem] font-medium tracking-[0.2em] text-luxury-gold uppercase sm:text-[0.6875rem]">
                        Aus unserer Küche
                      </p>
                      {caption ? (
                        <p className="mt-2 font-luxury-serif text-xl leading-tight text-[#fff7eb] sm:text-2xl lg:text-3xl">
                          {caption}
                        </p>
                      ) : null}
                    </div>
                  </button>
                </div>
              );
            })}
          </div>

          <div className="mt-5 flex flex-col gap-4 border-t border-luxury-bronze/30 pt-5 sm:mt-6 sm:flex-row sm:items-center sm:justify-between sm:pt-6">
            <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center sm:gap-6">
              <p className="shrink-0 font-luxury-sans text-sm tracking-[0.18em] text-luxury-gold uppercase">
                {formatCounter(currentIndex, total)}
              </p>
              {activeCaption ? (
                <p className="hidden truncate font-luxury-serif text-lg text-luxury-cream lg:block">
                  {activeCaption}
                </p>
              ) : null}
              <button
                type="button"
                onClick={() => openLightboxAt(currentIndex)}
                className="w-fit font-luxury-sans text-[0.6875rem] font-medium tracking-[0.22em] text-luxury-cream/70 uppercase underline-offset-4 transition-colors hover:text-luxury-gold hover:underline"
              >
                Vollbild
              </button>
            </div>
            {total > 1 ? (
              <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                <button
                  type="button"
                  onClick={showPrev}
                  className="inline-flex h-11 w-11 items-center justify-center border border-luxury-cream/25 bg-transparent text-2xl text-luxury-cream transition-colors hover:border-luxury-gold hover:text-luxury-gold focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-luxury-bronze"
                  aria-label="Vorheriges Gericht"
                >
                  ‹
                </button>
                <button
                  type="button"
                  onClick={showNext}
                  className="inline-flex h-11 w-11 items-center justify-center border border-luxury-cream/25 bg-transparent text-2xl text-luxury-cream transition-colors hover:border-luxury-gold hover:text-luxury-gold focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-luxury-bronze"
                  aria-label="Nächstes Gericht"
                >
                  ›
                </button>
              </div>
            ) : null}
          </div>

          {total > 1 ? (
            <div
              ref={thumbStripRef}
              className="mt-4 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mt-5 sm:gap-2.5"
            >
              {displayItems.map((item, index) => {
                const isActive = index === currentIndex;
                const thumbCaption = item.caption?.trim();
                return (
                  <button
                    key={item.id}
                    ref={(el) => {
                      thumbRefs.current[index] = el;
                    }}
                    type="button"
                    onClick={() => goToSlide(index)}
                    className={cn(
                      "relative h-14 w-20 shrink-0 overflow-hidden rounded-none bg-[#2c1d13] transition-opacity sm:h-20 sm:w-28",
                      "focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-luxury-bronze",
                      isActive
                        ? "opacity-100 ring-2 ring-luxury-gold"
                        : "opacity-55 hover:opacity-90",
                    )}
                    aria-label={
                      thumbCaption
                        ? `${thumbCaption} anzeigen`
                        : `Bild ${index + 1} anzeigen`
                    }
                    aria-current={isActive ? "true" : undefined}
                  >
                    <Image
                      src={item.imageUrl}
                      alt=""
                      fill
                      className="object-cover"
                      sizes="7rem"
                    />
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>
      </div>

      {isClient && lightboxIndex !== null
        ? createPortal(
            <GalleryLightbox
              items={displayItems}
              index={lightboxIndex}
              onClose={() => setLightboxIndex(null)}
              onIndexChange={setLightboxIndex}
            />,
            document.body,
          )
        : null}
    </section>
  );
}