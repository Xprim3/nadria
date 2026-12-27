import Image from "@/components/AppImage";
import { cn } from "@/lib/cn";
import type { ShowcaseDish } from "@/lib/public/homepage-showcase";

export function galleryDishCardClassName(className?: string) {
  return cn(
    "relative shrink-0 overflow-hidden rounded-[18px] bg-[#2c1d13]",
    "aspect-[4/3] w-full sm:aspect-[16/10]",
    className,
  );
}

export function GalleryDishCard({
  dish,
  unoptimizedImages = false,
  priority = false,
  onPhotoActivate,
}: {
  dish: ShowcaseDish;
  unoptimizedImages?: boolean;
  priority?: boolean;
  /** Fired when the guest taps the photo (not after a drag gesture). */
  onPhotoActivate?: () => void;
}) {
  const useRemote = unoptimizedImages || dish.imageUrl.startsWith("http");

  return (
    <article className={galleryDishCardClassName("h-full")}>
      <div className="relative h-full w-full">
        {onPhotoActivate ? (
          <button
            type="button"
            data-dish-photo-btn
            className="absolute inset-0 z-10 cursor-pointer touch-pan-x rounded-[18px] border-0 bg-transparent p-0"
            aria-label={`Nächster Teller anzeigen (${dish.title})`}
            onClick={() => {
              onPhotoActivate?.();
            }}
          />
        ) : null}
        <Image
          src={dish.imageUrl}
          alt={dish.alt}
          fill
          className="pointer-events-none object-cover select-none [-webkit-user-drag:none]"
          sizes="(min-width: 1024px) 560px, 88vw"
          loading={priority ? "eager" : "lazy"}
          priority={priority}
          unoptimized={useRemote}
          draggable={false}
          onDragStart={(event) => event.preventDefault()}
        />
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-luxury-dark/90 via-luxury-dark/25 to-transparent"
          aria-hidden
        />
        <div className="pointer-events-none absolute right-0 bottom-0 left-0 p-4 sm:p-6">
          <p className="font-luxury-sans text-[0.625rem] font-medium tracking-[0.2em] text-luxury-gold uppercase sm:text-[0.6875rem]">
            {dish.category}
          </p>
          <h3 className="mt-2 font-luxury-serif text-xl leading-tight text-[#fff7eb] sm:text-2xl lg:text-3xl">
            {dish.title}
          </h3>
          {dish.description ? (
            <p className="mt-2 font-luxury-sans text-sm leading-relaxed text-luxury-cream/82 sm:text-base">
              {dish.description}
            </p>
          ) : null}
        </div>
      </div>
    </article>
  );
}