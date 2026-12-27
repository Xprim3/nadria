"use client";

import Image from "@/components/AppImage";
import { LuxurySectionEyebrow } from "@/components/public/luxury/LuxurySectionEyebrow";
import { luxuryWrapClass } from "@/components/public/luxury/styles";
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
import type {
  PointerEvent as ReactPointerEvent,
  TransitionEvent as ReactTransitionEvent,
} from "react";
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

const LIGHTBOX_TRANSITION_MS = 300;
const LIGHTBOX_PHOTO_TRANSITION_MS = 280;

const lightboxIconButtonClass =
  "inline-flex h-11 w-11 touch-manipulation sm:h-12 sm:w-12 items-center justify-center rounded-full border border-luxury-gold/40 bg-luxury-dark/75 text-luxury-cream backdrop-blur-md shadow-lg transition-colors hover:border-luxury-gold hover:bg-luxury-dark/90 hover:text-luxury-gold focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-luxury-bronze";

const lightboxContentScaleClass =
  "motion-reduce:transition-none motion-reduce:transform-none origin-center transition-transform duration-300 ease-out";

const lightboxPhotoCrossfadeClass =
  "motion-reduce:transition-none transition-opacity duration-[280ms] ease-out";

function prefersReducedMotion() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function lightboxExitDelayMs() {
  return prefersReducedMotion() ? 0 : LIGHTBOX_TRANSITION_MS + 40;
}

function preloadGalleryImage(url: string): Promise<void> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.decoding = "async";
    img.onload = () => resolve();
    img.onerror = () => resolve();
    img.src = url;
  });
}

type PhotoCrossfade = {
  fromIndex: number;
  toIndex: number;
  showIncoming: boolean;
  captionPhase: "from" | "out" | "to";
  showToCaption: boolean;
};

function LightboxPhotoFrame({
  imageUrl,
  alt,
  unoptimized,
}: {
  imageUrl: string;
  alt: string;
  unoptimized?: boolean;
}) {
  return (
    <Image
      src={imageUrl}
      alt={alt}
      fill
      className="object-contain"
      sizes="(min-width: 1024px) 64rem, 100vw"
      priority
      unoptimized={unoptimized}
    />
  );
}

function IconChevronLeft() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
      aria-hidden
    >
      <path d="M15 18l-6-6 6-6" />
    </svg>
  );
}

function IconChevronRight() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
      aria-hidden
    >
      <path d="M9 18l6-6-6-6" />
    </svg>
  );
}

function IconClose() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
      aria-hidden
    >
      <path d="M18 6L6 18M6 6l12 12" />
    </svg>
  );
}

function GalleryLightbox({
  items,
  index,
  onClose,
  onIndexChange,
  unoptimizedImages = false,
}: {
  items: GalleryItem[];
  index: number;
  onClose: () => void;
  onIndexChange: (next: number) => void;
  unoptimizedImages?: boolean;
}) {
  const item = items[index];
  const total = items.length;
  const touchStartX = useRef<number | null>(null);
  const [contentEntered, setContentEntered] = useState(() =>
    typeof window !== "undefined" ? prefersReducedMotion() : false,
  );
  const [closing, setClosing] = useState(false);
  const [crossfade, setCrossfade] = useState<PhotoCrossfade | null>(null);
  const exitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const photoNavActiveRef = useRef(false);
  const exitRequestedRef = useRef(false);
  const finishClose = useCallback(() => {
    if (!exitRequestedRef.current) return;
    if (exitTimerRef.current) {
      clearTimeout(exitTimerRef.current);
      exitTimerRef.current = null;
    }
    exitRequestedRef.current = false;
    onClose();
  }, [onClose]);

  const requestClose = useCallback(() => {
    if (exitRequestedRef.current) return;
    exitRequestedRef.current = true;

    if (prefersReducedMotion()) {
      finishClose();
      return;
    }

    setClosing(true);
  }, [finishClose]);

  useEffect(() => {
    if (prefersReducedMotion()) return;

    const outer = requestAnimationFrame(() => {
      setContentEntered(true);
    });

    return () => {
      cancelAnimationFrame(outer);
    };
  }, []);

  useEffect(() => {
    if (!closing) return;

    exitTimerRef.current = setTimeout(() => {
      finishClose();
    }, lightboxExitDelayMs());

    return () => {
      if (exitTimerRef.current) {
        clearTimeout(exitTimerRef.current);
        exitTimerRef.current = null;
      }
    };
  }, [closing, finishClose]);

  useEffect(
    () => () => {
      if (exitTimerRef.current) {
        clearTimeout(exitTimerRef.current);
      }
    },
    [],
  );

  const pendingToIndexRef = useRef<number | null>(null);

  useEffect(() => {
    if (total < 2) return;
    const prevIndex = (index - 1 + total) % total;
    const nextIndex = (index + 1) % total;
    const prevUrl = items[prevIndex]?.imageUrl;
    const nextUrl = items[nextIndex]?.imageUrl;
    if (prevUrl) void preloadGalleryImage(prevUrl);
    if (nextUrl) void preloadGalleryImage(nextUrl);
  }, [index, items, total]);

  const completePhotoCrossfade = useCallback(() => {
    if (!photoNavActiveRef.current) return;
    const toIndex = pendingToIndexRef.current;
    if (toIndex === null) return;
    pendingToIndexRef.current = null;
    onIndexChange(toIndex);
    setCrossfade(null);
    photoNavActiveRef.current = false;
  }, [onIndexChange]);

  useEffect(() => {
    if (!crossfade?.showIncoming) return;
    const fallbackId = window.setTimeout(
      () => completePhotoCrossfade(),
      LIGHTBOX_PHOTO_TRANSITION_MS + 80,
    );
    return () => clearTimeout(fallbackId);
  }, [
    completePhotoCrossfade,
    crossfade?.fromIndex,
    crossfade?.showIncoming,
    crossfade?.toIndex,
  ]);

  const navigateToIndex = useCallback(
    async (nextIndex: number) => {
      if (total < 2 || nextIndex === index) return;
      if (photoNavActiveRef.current) return;

      if (prefersReducedMotion()) {
        onIndexChange(nextIndex);
        return;
      }

      const nextUrl = items[nextIndex]?.imageUrl;
      if (!nextUrl) return;

      photoNavActiveRef.current = true;
      pendingToIndexRef.current = nextIndex;
      await preloadGalleryImage(nextUrl);

      setCrossfade({
        fromIndex: index,
        toIndex: nextIndex,
        showIncoming: false,
        captionPhase: "from",
        showToCaption: false,
      });

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setCrossfade((current) =>
            current
              ? {
                  ...current,
                  showIncoming: true,
                  captionPhase: "out",
                }
              : current,
          );
        });
      });
    },
    [index, items, onIndexChange, total],
  );

  const onIncomingPhotoTransitionEnd = useCallback(
    (event: ReactTransitionEvent<HTMLDivElement>) => {
      if (event.propertyName !== "opacity") return;
      const opacity = Number(getComputedStyle(event.currentTarget).opacity);
      if (opacity < 0.5) return;
      completePhotoCrossfade();
    },
    [completePhotoCrossfade],
  );

  const onCaptionTransitionEnd = useCallback(
    (event: ReactTransitionEvent<HTMLParagraphElement>) => {
      if (event.propertyName !== "opacity") return;
      if (Number(getComputedStyle(event.currentTarget).opacity) > 0.05) return;

      setCrossfade((current) => {
        if (!current || current.captionPhase !== "out") return current;
        return {
          ...current,
          captionPhase: "to",
          showToCaption: false,
        };
      });

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setCrossfade((current) =>
            current?.captionPhase === "to"
              ? { ...current, showToCaption: true }
              : current,
          );
        });
      });
    },
    [],
  );

  const goPrev = useCallback(() => {
    void navigateToIndex((index - 1 + total) % total);
  }, [index, navigateToIndex, total]);

  const goNext = useCallback(() => {
    void navigateToIndex((index + 1) % total);
  }, [index, navigateToIndex, total]);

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
        requestClose();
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
  }, [goNext, goPrev, requestClose]);

  if (!item) return null;

  const caption = items[index]?.caption?.trim();
  const fromCaption = crossfade
    ? items[crossfade.fromIndex]?.caption?.trim()
    : null;
  const toCaption = crossfade ? items[crossfade.toIndex]?.caption?.trim() : null;

  const captionText = crossfade
    ? crossfade.captionPhase === "to"
      ? toCaption
      : fromCaption
    : caption;

  const captionOpacityClass = !crossfade
    ? "opacity-100"
    : crossfade.captionPhase === "from"
      ? "opacity-100"
      : crossfade.captionPhase === "out"
        ? "opacity-0"
        : crossfade.showToCaption
          ? "opacity-100"
          : "opacity-0";

  const counterIndex = crossfade
    ? crossfade.captionPhase === "to" && crossfade.showToCaption
      ? crossfade.toIndex
      : crossfade.fromIndex
    : index;
  const incomingPhotoOpacityClass = crossfade?.showIncoming
    ? "opacity-100"
    : "opacity-0";
  const contentScaleClass =
    contentEntered && !closing ? "scale-100" : "scale-[0.98]";

  return (
    <div
      className="fixed inset-0 z-[100] flex h-dvh items-center justify-center overscroll-contain touch-none bg-luxury-dark p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Galerie Vollansicht"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) requestClose();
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
        onClick={requestClose}
        className={cn(
          lightboxIconButtonClass,
          "absolute top-[max(1rem,env(safe-area-inset-top))] right-2.5 z-20 sm:right-4",
        )}
        aria-label="Schließen"
      >
        <IconClose />
      </button>

      <div
        className={cn(
          "flex w-full max-w-5xl flex-col items-center gap-4",
          lightboxContentScaleClass,
          contentScaleClass,
        )}
      >
        <div className="flex max-h-[min(85dvh,52rem)] w-full flex-col items-center gap-4">
        <div className="relative h-[min(70dvh,42rem)] w-full overflow-hidden">
          {crossfade ? (
            <>
              <div className="absolute inset-0 opacity-100">
                <LightboxPhotoFrame
                  imageUrl={items[crossfade.fromIndex].imageUrl}
                  alt={fromCaption || "Galerie"}
                  unoptimized={unoptimizedImages}
                />
              </div>
              <div
                className={cn(
                  "absolute inset-0",
                  lightboxPhotoCrossfadeClass,
                  incomingPhotoOpacityClass,
                )}
                onTransitionEnd={onIncomingPhotoTransitionEnd}
              >
                <LightboxPhotoFrame
                  imageUrl={items[crossfade.toIndex].imageUrl}
                  alt={toCaption || "Galerie"}
                  unoptimized={unoptimizedImages}
                />
              </div>
            </>
          ) : (
            <div className="absolute inset-0 opacity-100">
              <LightboxPhotoFrame
                imageUrl={item.imageUrl}
                alt={caption || "Galerie"}
                unoptimized={unoptimizedImages}
              />
            </div>
          )}
          {total > 1 ? (
            <button
              type="button"
              onClick={goPrev}
              className={cn(
                lightboxIconButtonClass,
                "absolute top-1/2 left-2.5 z-10 -translate-y-1/2 sm:left-4",
              )}
              aria-label="Vorheriges Bild"
            >
              <IconChevronLeft />
            </button>
          ) : null}
          {total > 1 ? (
            <button
              type="button"
              onClick={goNext}
              className={cn(
                lightboxIconButtonClass,
                "absolute top-1/2 right-2.5 z-10 -translate-y-1/2 sm:right-4",
              )}
              aria-label="Nächstes Bild"
            >
              <IconChevronRight />
            </button>
          ) : null}
        </div>
        <div className="flex min-h-[4.5rem] w-full max-w-3xl flex-col items-center justify-end gap-2 px-2 text-center">
          {captionText ? (
            <p
              className={cn(
                "font-luxury-serif text-xl text-luxury-cream sm:text-2xl",
                lightboxPhotoCrossfadeClass,
                captionOpacityClass,
              )}
              onTransitionEnd={onCaptionTransitionEnd}
            >
              {captionText}
            </p>
          ) : (
            <span className="block min-h-[1.75rem]" aria-hidden />
          )}
          <p className="font-luxury-sans text-sm tracking-[0.14em] text-luxury-cream/70 uppercase">
            {counterIndex + 1} / {total}
          </p>
        </div>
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
  unoptimizedImages = false,
}: {
  items: PublicSitePayload["gallery"];
  /** Dev-only: skip /_next/image when remote dish photos are already absolute URLs. */
  unoptimizedImages?: boolean;
}) {
  const displayItems = useMemo(() => orderGalleryItems(items), [items]);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const isClient = useIsClient();

  const slidePointerRef = useRef({ x: 0, y: 0, dragging: false });

  if (!displayItems) {
    return null;
  }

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
            <LuxurySectionEyebrow>Galerie</LuxurySectionEyebrow>
            <h2
              id="gallery-title"
              className="mt-4 max-w-2xl font-luxury-serif text-section-gallery leading-[1.04] font-normal tracking-tight text-luxury-cream"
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
                    className="group relative block h-full w-full touch-manipulation text-left focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-luxury-bronze"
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
                      unoptimized={unoptimizedImages}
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
        </div>
      </div>

      {isClient && lightboxIndex !== null
        ? createPortal(
            <GalleryLightbox
              items={displayItems}
              index={lightboxIndex}
              onClose={() => setLightboxIndex(null)}
              onIndexChange={setLightboxIndex}
              unoptimizedImages={unoptimizedImages}
            />,
            document.body,
          )
        : null}
    </section>
  );
}