"use client";

import Image from "@/components/AppImage";
import {
  promoDismissSignature,
  type PublicPromoPoster,
} from "@/lib/promo";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

const DISMISS_MS = 2 * 60 * 60 * 1000;
const STORAGE_KEY = "adriade-promo-modal-dismiss";
const PROMO_MAX_HEIGHT_VH = 0.78;
const PROMO_MAX_HEIGHT_PX = 820;
const PROMO_MAX_WIDTH_VW = 0.92;
const PROMO_MAX_WIDTH_REM = 42;
const DIALOG_PADDING_Y_PX = 32;
const CLOSE_BUTTON_HEIGHT_PX = 40;
const CLOSE_BUTTON_GAP_PX = 12;
const CLOSE_BUTTON_OVERFLOW_TOP_PX =
  CLOSE_BUTTON_HEIGHT_PX + CLOSE_BUTTON_GAP_PX;
const DOTS_ROW_PX = 48;
const FALLBACK_DIMENSIONS = { w: 720, h: 960 };

type DismissState = {
  at: number;
  signature: string;
};

type ImageDimensions = { w: number; h: number };

function readDismiss(): DismissState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      at?: unknown;
      signature?: unknown;
      path?: unknown;
    };
    if (typeof parsed?.at !== "number") return null;
    if (typeof parsed.signature === "string") {
      return { at: parsed.at, signature: parsed.signature };
    }
    if (typeof parsed.path === "string") {
      return { at: parsed.at, signature: parsed.path };
    }
    return null;
  } catch {
    return null;
  }
}

function writeDismiss(signature: string) {
  const payload = { at: Date.now(), signature, path: signature };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
}

function shouldShow(signature: string) {
  const dismiss = readDismiss();
  if (!dismiss) return true;
  if (dismiss.signature !== signature) return true;
  return Date.now() - dismiss.at >= DISMISS_MS;
}

function useIsClient() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

function readPromoMaxBounds(multiple: boolean): ImageDimensions {
  if (typeof window === "undefined") {
    return { w: 360, h: 560 };
  }
  const rootRem =
    Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  let maxH = Math.min(
    window.innerHeight * PROMO_MAX_HEIGHT_VH,
    PROMO_MAX_HEIGHT_PX,
  );
  maxH -= DIALOG_PADDING_Y_PX;
  maxH -= CLOSE_BUTTON_OVERFLOW_TOP_PX;
  if (multiple) {
    maxH -= DOTS_ROW_PX;
  }
  maxH = Math.max(120, maxH);

  return {
    w: Math.min(
      window.innerWidth * PROMO_MAX_WIDTH_VW,
      PROMO_MAX_WIDTH_REM * rootRem,
    ),
    h: maxH,
  };
}

function usePromoMaxBounds(active: boolean, multiple: boolean) {
  const [bounds, setBounds] = useState<ImageDimensions>({
    w: 360,
    h: 560,
  });

  useEffect(() => {
    if (!active) return;
    const update = () => {
      const next = readPromoMaxBounds(multiple);
      setBounds((current) =>
        current.w === next.w && current.h === next.h ? current : next,
      );
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [active, multiple]);

  return bounds;
}

function loadImageDimensions(src: string): Promise<ImageDimensions> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.decoding = "async";
    img.onload = () => {
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      if (w > 0 && h > 0) {
        resolve({ w, h });
        return;
      }
      reject(new Error("Missing natural dimensions"));
    };
    img.onerror = () => reject(new Error("Failed to load image"));
    img.src = src;
  });
}

function fitPromoFrame(
  natural: ImageDimensions,
  maxBounds: ImageDimensions,
): ImageDimensions {
  const scale = Math.min(
    maxBounds.w / natural.w,
    maxBounds.h / natural.h,
    1,
  );
  return {
    w: Math.max(1, Math.round(natural.w * scale)),
    h: Math.max(1, Math.round(natural.h * scale)),
  };
}

function posterDimensions(
  poster: PublicPromoPoster,
  dimensionsById: Record<string, ImageDimensions>,
): ImageDimensions {
  return dimensionsById[poster.id] ?? FALLBACK_DIMENSIONS;
}

function posterFrame(
  poster: PublicPromoPoster,
  dimensionsById: Record<string, ImageDimensions>,
  maxBounds: ImageDimensions,
): ImageDimensions {
  return fitPromoFrame(posterDimensions(poster, dimensionsById), maxBounds);
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

const CARD_SHELL_CLASS =
  "promo-poster-card rounded-2xl ring-1 ring-inset ring-white/80";
const PROMO_ARROW_CLASS =
  "promo-poster-arrow absolute top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/70 bg-stone-950/80 text-white shadow-lg transition hover:bg-red-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-100";
const CARD_MEDIA_CLASS = "overflow-hidden rounded-2xl";

function PosterImage({
  src,
  frame,
  onNaturalDimensions,
  priority = true,
}: {
  src: string;
  frame: ImageDimensions;
  onNaturalDimensions?: (dimensions: ImageDimensions) => void;
  priority?: boolean;
}) {
  return (
    <div
      className="relative"
      style={{ width: frame.w, height: frame.h }}
    >
      <Image
        src={src}
        alt="Aktuelle Aktion"
        fill
        className="object-contain object-center"
        sizes="(min-width: 1024px) 672px, 92vw"
        onLoad={(event) => {
          const img = event.currentTarget;
          const w = img.naturalWidth;
          const h = img.naturalHeight;
          if (w > 0 && h > 0) {
            onNaturalDimensions?.({ w, h });
          }
        }}
        {...(priority ? { priority: true } : { loading: "lazy" as const })}
      />
    </div>
  );
}

function PromoCard({
  poster,
  frame,
  posterIndex,
  onNaturalDimensions,
  onLinkClick,
}: {
  poster: PublicPromoPoster;
  frame: ImageDimensions;
  posterIndex: number;
  onNaturalDimensions: (dimensions: ImageDimensions) => void;
  onLinkClick: (event: React.MouseEvent<HTMLAnchorElement>) => void;
}) {
  const image = (
    <PosterImage
      src={poster.imageUrl}
      frame={frame}
      priority={posterIndex === 0}
      onNaturalDimensions={onNaturalDimensions}
    />
  );

  const shellStyle = { width: frame.w, height: frame.h };

  if (poster.linkUrl) {
    return (
      <a
        href={poster.linkUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={`block shrink-0 ${CARD_SHELL_CLASS}`}
        style={shellStyle}
        onClick={onLinkClick}
      >
        <div className={`h-full w-full ${CARD_MEDIA_CLASS}`}>{image}</div>
      </a>
    );
  }

  return (
    <div
      className={`shrink-0 ${CARD_SHELL_CLASS}`}
      style={shellStyle}
    >
      <div className={`h-full w-full ${CARD_MEDIA_CLASS}`}>{image}</div>
    </div>
  );
}

export function PromoModal({ posters }: { posters: PublicPromoPoster[] }) {
  const titleId = useId();
  const scrollerId = useId();
  const signature = promoDismissSignature(posters);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const swipeRef = useRef({ moved: false });
  const mounted = useIsClient();
  const [open, setOpen] = useState(false);
  const [visible, setVisible] = useState(false);
  const [index, setIndex] = useState(0);
  const [indexSignature, setIndexSignature] = useState(signature);
  const [dimensionsById, setDimensionsById] = useState<
    Record<string, ImageDimensions>
  >({});
  const multiple = posters.length >= 2;
  const maxBounds = usePromoMaxBounds(mounted && open, multiple);

  if (signature !== indexSignature) {
    setIndexSignature(signature);
    setIndex(0);
  }

  const rememberDimensions = useCallback(
    (posterId: string, dimensions: ImageDimensions) => {
      setDimensionsById((current) => {
        const existing = current[posterId];
        if (
          existing &&
          existing.w === dimensions.w &&
          existing.h === dimensions.h
        ) {
          return current;
        }
        return { ...current, [posterId]: dimensions };
      });
    },
    [],
  );

  const layout = useMemo(() => {
    const frames = posters.map((poster) =>
      posterFrame(poster, dimensionsById, maxBounds),
    );
    const trackMinHeight =
      frames.length > 0 ? Math.max(...frames.map((frame) => frame.h)) : 1;
    const columnWidth =
      frames.length > 0 ? Math.max(...frames.map((frame) => frame.w)) : maxBounds.w;
    return { frames, trackMinHeight, columnWidth };
  }, [posters, dimensionsById, maxBounds]);

  const snapScrollerPage = useCallback(
    (targetIndex: number, behavior: ScrollBehavior = "auto") => {
      const scroller = scrollerRef.current;
      if (!scroller || scroller.clientWidth <= 0) return;
      const left = targetIndex * scroller.clientWidth;
      scroller.scrollTo({ left, behavior });
      if (behavior === "auto") {
        scroller.scrollLeft = left;
      }
    },
    [],
  );

  const goTo = useCallback(
    (next: number) => {
      const count = posters.length;
      if (count < 2) return;
      const wrapped = ((next % count) + count) % count;
      setIndex(wrapped);
      const reduceMotion = prefersReducedMotion();
      snapScrollerPage(wrapped, reduceMotion ? "auto" : "smooth");
    },
    [posters.length, snapScrollerPage],
  );

  useEffect(() => {
    if (!mounted || posters.length === 0 || !shouldShow(signature)) return;

    let cancelled = false;
    void (async () => {
      const pairs = await Promise.all(
        posters.map(async (poster) => {
          try {
            const dimensions = await loadImageDimensions(poster.imageUrl);
            return [poster.id, dimensions] as const;
          } catch {
            return [poster.id, FALLBACK_DIMENSIONS] as const;
          }
        }),
      );
      if (cancelled) return;
      setDimensionsById((current) => {
        const merged = { ...current };
        for (const [id, dimensions] of pairs) {
          merged[id] = dimensions;
        }
        return merged;
      });
    })();

    return () => {
      cancelled = true;
    };
  }, [mounted, posters, signature]);

  useEffect(() => {
    if (!mounted || posters.length === 0) return;
    if (!shouldShow(signature)) return;

    const openTimer = window.setTimeout(() => {
      setOpen(true);
    }, 450);

    return () => window.clearTimeout(openTimer);
  }, [mounted, posters.length, signature]);

  useEffect(() => {
    if (!open) return;
    const poster = posters[index] ?? posters[0];
    if (!poster || !dimensionsById[poster.id]) return;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reduceMotion) {
      const shown = window.setTimeout(() => setVisible(true), 0);
      return () => window.clearTimeout(shown);
    }

    const outer = requestAnimationFrame(() => {
      requestAnimationFrame(() => setVisible(true));
    });
    return () => cancelAnimationFrame(outer);
  }, [open, posters, index, dimensionsById]);

  useEffect(() => {
    if (!open) return;
    snapScrollerPage(0, "auto");
  }, [open, signature, snapScrollerPage]);

  useEffect(() => {
    if (!open || posters.length < 2) return;
    const outer = requestAnimationFrame(() => {
      snapScrollerPage(index, "auto");
    });
    return () => cancelAnimationFrame(outer);
  }, [open, index, posters.length, layout.columnWidth, snapScrollerPage]);

  useEffect(() => {
    if (!open) return;
    const scroller = scrollerRef.current;
    if (!scroller) return;

    const snapToNearestPage = () => {
      if (scroller.clientWidth <= 0) return;
      const pageWidth = scroller.clientWidth;
      const nearest = Math.round(scroller.scrollLeft / pageWidth);
      const clamped = Math.min(posters.length - 1, Math.max(0, nearest));
      const target = clamped * pageWidth;
      if (Math.abs(scroller.scrollLeft - target) > 0.5) {
        scroller.scrollLeft = target;
      }
    };

    scroller.addEventListener("scrollend", snapToNearestPage);
    return () => scroller.removeEventListener("scrollend", snapToNearestPage);
  }, [open, posters.length, signature]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setVisible(false);
        writeDismiss(signature);
        window.setTimeout(() => setOpen(false), 280);
        return;
      }
      if (posters.length < 2) return;
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      const delta = event.key === "ArrowRight" ? 1 : -1;
      goTo(index + delta);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, signature, posters.length, index, goTo]);

  function close() {
    setVisible(false);
    writeDismiss(signature);
    window.setTimeout(() => setOpen(false), 280);
  }

  function requestClose() {
    if (swipeRef.current.moved) {
      swipeRef.current.moved = false;
      return;
    }
    close();
  }

  function onPosterLinkClick(event: React.MouseEvent<HTMLAnchorElement>) {
    if (swipeRef.current.moved) {
      event.preventDefault();
      event.stopPropagation();
      swipeRef.current.moved = false;
      return;
    }
    close();
  }

  function onScrollerPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    const startX = event.clientX;
    const startY = event.clientY;
    swipeRef.current.moved = false;
    const mark = (ev: PointerEvent) => {
      if (
        Math.abs(ev.clientX - startX) > 10 ||
        Math.abs(ev.clientY - startY) > 10
      ) {
        swipeRef.current.moved = true;
      }
    };
    const end = () => {
      window.removeEventListener("pointermove", mark);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      window.setTimeout(() => {
        swipeRef.current.moved = false;
      }, 400);
    };
    window.addEventListener("pointermove", mark);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  }

  function onScrollerScroll(event: React.UIEvent<HTMLDivElement>) {
    const el = event.currentTarget;
    if (el.clientWidth <= 0) return;
    const next = Math.round(el.scrollLeft / el.clientWidth);
    const clamped = Math.min(posters.length - 1, Math.max(0, next));
    setIndex((current) => (current === clamped ? current : clamped));
  }

  const primary = posters[0];
  if (!mounted || !open || !primary) return null;

  if (!dimensionsById[primary.id]) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <button
        type="button"
        className={`absolute inset-0 bg-stone-950/55 backdrop-blur-[2px] transition-opacity duration-300 ease-out ${
          visible ? "opacity-100" : "opacity-0"
        }`}
        aria-label="Schließen"
        onClick={multiple ? requestClose : close}
      />
      <button
        type="button"
        onClick={multiple ? requestClose : close}
        className="absolute top-4 right-4 z-30 flex h-10 w-10 items-center justify-center rounded-full border border-white/70 bg-stone-950 text-white shadow-lg transition hover:bg-red-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-100 sm:top-6 sm:right-6"
        aria-label="Schließen"
      >
        <svg
          className="h-5 w-5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={1.75}
          aria-hidden
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M6 18 18 6M6 6l12 12"
          />
        </svg>
      </button>
      <div
        className={`relative z-10 transition-[opacity,transform] duration-300 ease-out ${
          visible
            ? "translate-y-0 scale-100 opacity-100"
            : "translate-y-2 scale-[0.98] opacity-0"
        }`}
        style={{ width: layout.columnWidth }}
      >
        <h2 id={titleId} className="sr-only">
          Aktion
        </h2>
        {multiple ? (
          <div
            className="relative w-full"
            style={{ height: layout.trackMinHeight }}
          >
            <div
              className="h-full w-full overflow-hidden"
              style={{ height: layout.trackMinHeight }}
            >
              <div
                id={scrollerId}
                ref={scrollerRef}
                className="flex h-full w-full min-w-0 snap-x snap-mandatory overflow-x-auto overscroll-x-contain touch-pan-x [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                onScroll={onScrollerScroll}
                onPointerDown={onScrollerPointerDown}
                aria-label="Aktionen"
              >
                {posters.map((poster, posterIndex) => {
                  const frame = layout.frames[posterIndex];
                  const slideOffset = Math.max(
                    0,
                    (layout.trackMinHeight - frame.h) / 2,
                  );
                  return (
                    <div
                      key={poster.id}
                      className="flex min-w-0 shrink-0 grow-0 basis-full snap-center snap-always justify-center"
                    >
                      <div
                        className="shrink-0"
                        style={{ paddingTop: slideOffset }}
                      >
                        <PromoCard
                          poster={poster}
                          frame={frame}
                          posterIndex={posterIndex}
                          onNaturalDimensions={(dimensions) =>
                            rememberDimensions(poster.id, dimensions)
                          }
                          onLinkClick={onPosterLinkClick}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <button
              type="button"
              className={`${PROMO_ARROW_CLASS} left-0 -translate-x-[calc(100%+0.75rem)]`}
              aria-label="Vorherige Aktion"
              aria-controls={scrollerId}
              onClick={() => goTo(index - 1)}
            >
              <svg
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.75}
                aria-hidden
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15 6 9 12l6 6"
                />
              </svg>
            </button>
            <button
              type="button"
              className={`${PROMO_ARROW_CLASS} right-0 translate-x-[calc(100%+0.75rem)]`}
              aria-label="Nächste Aktion"
              aria-controls={scrollerId}
              onClick={() => goTo(index + 1)}
            >
              <svg
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.75}
                aria-hidden
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m9 6 6 6-6 6"
                />
              </svg>
            </button>
          </div>
        ) : (
          <PromoCard
            poster={primary}
            frame={layout.frames[0]}
            posterIndex={0}
            onNaturalDimensions={(dimensions) =>
              rememberDimensions(primary.id, dimensions)
            }
            onLinkClick={onPosterLinkClick}
          />
        )}
        {multiple ? (
          <div className="mt-1 flex flex-wrap items-center justify-center">
            {posters.map((poster, posterIndex) => (
              <button
                key={poster.id}
                type="button"
                className="flex h-11 w-11 items-center justify-center"
                aria-label={`Aktion ${posterIndex + 1} von ${posters.length}`}
                aria-current={posterIndex === index ? "true" : undefined}
                aria-controls={scrollerId}
                onClick={() => goTo(posterIndex)}
              >
                <span
                  className={`rounded-full ${
                    posterIndex === index
                      ? "h-2.5 w-2.5 bg-white"
                      : "h-2 w-2 bg-white/50"
                  }`}
                />
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}