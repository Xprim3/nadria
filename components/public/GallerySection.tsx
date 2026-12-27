"use client";

import Image from "@/components/AppImage";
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

const LIGHTBOX_TRANSITION_MS = 300;
const LIGHTBOX_PHOTO_TRANSITION_MS = 280;

const lightboxIconButtonClass =
  "inline-flex h-11 w-11 touch-manipulation sm:h-12 sm:w-12 items-center justify-center rounded-full border border-luxury-gold/40 bg-luxury-dark/75 text-luxury-cream backdrop-blur-md shadow-lg transition-colors hover:border-luxury-gold hover:bg-luxury-dark/90 hover:text-luxury-gold focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-luxury-bronze";

const lightboxBackdropMotionClass =
  "motion-reduce:transition-none transition-opacity duration-300 ease-out";

const lightboxPanelMotionClass =
  "motion-reduce:transition-none motion-reduce:transform-none transition-[transform,opacity] duration-300 ease-out";

const lightboxPhotoMotionClass =
  "motion-reduce:transition-none motion-reduce:transform-none transition-[transform,opacity] duration-[280ms] ease-out";

function prefersReducedMotion() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function lightboxExitDelayMs() {
  return prefersReducedMotion() ? 0 : LIGHTBOX_TRANSITION_MS + 40;
}

function lightboxPhotoStepDelayMs() {
  return prefersReducedMotion() ? 0 : LIGHTBOX_PHOTO_TRANSITION_MS / 2;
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
}: {
  items: GalleryItem[];
  index: number;
  onClose: () => void;
  onIndexChange: (next: number) => void;
}) {
  const item = items[index];
  const total = items.length;
  const touchStartX = useRef<number | null>(null);
  const [visible, setVisible] = useState(false);
  const [photoVisible, setPhotoVisible] = useState(true);
  const [photoSlideEnterClass, setPhotoSlideEnterClass] =
    useState("translate-x-0");
  const exitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const photoNavTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const photoNavActiveRef = useRef(false);
  const exitRequestedRef = useRef(false);

  const finishClose = useCallback(() => {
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
    setVisible(false);
  }, []);

  useEffect(() => {
    let cancelled = false;

    if (prefersReducedMotion()) {
      queueMicrotask(() => {
        if (!cancelled) setVisible(true);
      });
      return () => {
        cancelled = true;
      };
    }

    queueMicrotask(() => {
      if (cancelled) return;
      setVisible(false);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          if (!cancelled) setVisible(true);
        });
      });
    });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (visible || !exitRequestedRef.current) return;

    if (lightboxExitDelayMs() === 0) {
      queueMicrotask(() => finishClose());
      return;
    }

    exitTimerRef.current = setTimeout(() => {
      finishClose();
    }, lightboxExitDelayMs());

    return () => {
      if (exitTimerRef.current) {
        clearTimeout(exitTimerRef.current);
        exitTimerRef.current = null;
      }
    };
  }, [visible, finishClose]);

  useEffect(
    () => () => {
      if (exitTimerRef.current) {
        clearTimeout(exitTimerRef.current);
      }
      if (photoNavTimerRef.current) {
        clearTimeout(photoNavTimerRef.current);
      }
    },
    [],
  );

  const navigateToIndex = useCallback(
    (nextIndex: number, direction: -1 | 1) => {
      if (total < 2 || nextIndex === index) return;
      if (photoNavActiveRef.current) return;

      if (prefersReducedMotion()) {
        onIndexChange(nextIndex);
        return;
      }

      photoNavActiveRef.current = true;
      const enterClass =
        direction > 0 ? "translate-x-3" : "-translate-x-3";

      setPhotoVisible(false);

      photoNavTimerRef.current = setTimeout(() => {
        photoNavTimerRef.current = null;
        onIndexChange(nextIndex);
        setPhotoSlideEnterClass(enterClass);
        setPhotoVisible(false);

        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            setPhotoVisible(true);
            setPhotoSlideEnterClass("translate-x-0");
          });
        });

        photoNavTimerRef.current = setTimeout(() => {
          photoNavTimerRef.current = null;
          photoNavActiveRef.current = false;
        }, LIGHTBOX_PHOTO_TRANSITION_MS + 40);
      }, lightboxPhotoStepDelayMs());
    },
    [index, onIndexChange, total],
  );

  const goPrev = useCallback(() => {
    navigateToIndex((index - 1 + total) % total, -1);
  }, [index, navigateToIndex, total]);

  const goNext = useCallback(() => {
    navigateToIndex((index + 1) % total, 1);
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

  const caption = item.caption?.trim();

  const backdropVisibleClass = visible ? "opacity-100" : "opacity-0";
  const panelVisibleClass = visible
    ? "scale-100 opacity-100"
    : "scale-[0.96] opacity-0";
  const photoVisibleClass = photoVisible ? "opacity-100" : "opacity-0";

  return (
    <div
      className={cn(
        "fixed inset-0 z-[100] flex h-dvh items-center justify-center overscroll-contain touch-none bg-luxury-dark/95 p-4 backdrop-blur-sm sm:p-6",
        lightboxBackdropMotionClass,
        backdropVisibleClass,
      )}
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
          "absolute top-[max(1rem,env(safe-area-inset-top))] right-2.5 sm:right-4",
        )}
        aria-label="Schließen"
      >
        <IconClose />
      </button>

      <div
        className={cn(
          "flex max-h-[min(85dvh,52rem)] w-full max-w-5xl flex-col items-center gap-4",
          lightboxPanelMotionClass,
          panelVisibleClass,
        )}
      >
        <div className="relative h-[min(70dvh,42rem)] w-full overflow-hidden">
          <div
            className={cn(
              "relative h-full w-full",
              lightboxPhotoMotionClass,
              photoVisibleClass,
              photoSlideEnterClass,
            )}
          >
            <Image
              src={item.imageUrl}
              alt={caption || "Galerie"}
              fill
              className="object-contain"
              sizes="(min-width: 1024px) 64rem, 100vw"
              priority
            />
          </div>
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
        <div
          className={cn(
            "flex w-full max-w-3xl flex-col items-center gap-2 px-2 text-center",
            lightboxPhotoMotionClass,
            photoVisibleClass,
          )}
        >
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
            />,
            document.body,
          )
        : null}
    </section>
  );
}