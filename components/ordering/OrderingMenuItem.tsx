"use client";

import Image from "@/components/AppImage";
import {
  ORDERING_QTY_MINUS_BTN,
  ORDERING_QTY_PLUS_BTN,
} from "@/components/ordering/ordering-quantity-buttons";
import type { CatalogMenuItem } from "@/lib/ordering/catalog";
import { formatPriceCentsDe } from "@/lib/format";

const ORDERING_TOUCH = "touch-manipulation";

/** Mobile/tablet: full-size tap targets; desktop: 32px stepper, 36px add. */
const QTY_BTN_RESPONSIVE =
  "h-9 w-9 text-lg max-lg:h-9 max-lg:w-9 lg:h-8 lg:w-8 lg:text-base";

const ADD_BTN_RESPONSIVE =
  "h-10 w-10 text-lg max-lg:h-10 max-lg:w-10 lg:h-9 lg:w-9 lg:text-lg";

const DISH_IMAGE_CLASS =
  "rounded-xl object-cover shrink-0 w-20 h-20 sm:w-24 sm:h-24 lg:w-24 lg:h-24 xl:w-28 xl:h-28 2xl:w-32 2xl:h-32";

function DishPhoto({ item }: { item: CatalogMenuItem }) {
  if (!item.imageUrl) return null;
  return (
    <Image
      src={item.imageUrl}
      alt={item.name}
      width={128}
      height={128}
      className={DISH_IMAGE_CLASS}
      sizes="(max-width: 640px) 80px, (max-width: 1280px) 96px, 128px"
      loading="lazy"
    />
  );
}

export function OrderingMenuItem({
  item,
  inCartQty,
  isSimpleInCart,
  onAddSimple,
  onOpenCustomize,
  onAdjustSimpleQty,
}: {
  item: CatalogMenuItem;
  inCartQty: number;
  isSimpleInCart: boolean;
  onAddSimple: () => void;
  onOpenCustomize: () => void;
  onAdjustSimpleQty: (delta: number) => void;
}) {
  const hasModifiers = item.modifierGroups.length > 0;

  const controls = (
    <div className="flex shrink-0 items-center justify-end">
      {hasModifiers ? (
        <button
          type="button"
          onClick={onOpenCustomize}
          className={`relative inline-flex h-10 min-w-10 items-center justify-center rounded-full px-4 text-sm font-semibold transition-colors max-lg:min-h-[44px] lg:h-9 lg:min-h-9 lg:min-w-[6.75rem] lg:px-4 lg:text-sm ${ORDERING_TOUCH} ${
            inCartQty > 0
              ? "bg-amber-200 text-stone-950 ring-2 ring-red-900/25"
              : "bg-red-900 text-amber-50 hover:bg-[#6e1919]"
          }`}
        >
          Anpassen
          {inCartQty > 0 ? (
            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-200 px-1 text-xs font-bold text-stone-950 ring-2 ring-[#faf7f2] lg:h-5 lg:min-w-5">
              {inCartQty}
            </span>
          ) : null}
        </button>
      ) : isSimpleInCart ? (
        <div className="flex items-center gap-1.5 lg:gap-1.5">
          <button
            type="button"
            onClick={() => onAdjustSimpleQty(-1)}
            className={`${ORDERING_QTY_MINUS_BTN} ${QTY_BTN_RESPONSIVE}`}
            aria-label="Menge verringern"
          >
            −
          </button>
          <span className="w-8 text-center text-base font-semibold tabular-nums lg:w-7 lg:text-sm">
            {inCartQty}
          </span>
          <button
            type="button"
            onClick={() => onAdjustSimpleQty(1)}
            className={`${ORDERING_QTY_PLUS_BTN} ${QTY_BTN_RESPONSIVE}`}
            aria-label="Menge erhöhen"
          >
            +
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={onAddSimple}
          className={`inline-flex items-center justify-center rounded-full bg-red-900 font-semibold text-amber-50 transition-colors hover:bg-[#6e1919] ${ADD_BTN_RESPONSIVE} ${ORDERING_TOUCH}`}
          aria-label={`${item.name} hinzufügen`}
        >
          +
        </button>
      )}
    </div>
  );

  return (
    <li
      className={`flex gap-3 py-4 sm:gap-4 lg:h-full lg:gap-4 lg:rounded-2xl lg:border lg:border-stone-200/90 lg:bg-white lg:p-4 lg:py-4 lg:shadow-[0_1px_3px_rgba(28,25,23,0.05)] lg:transition-[box-shadow,border-color,transform] lg:duration-200 motion-reduce:lg:transition-none lg:hover:border-amber-200/90 lg:hover:shadow-[0_6px_22px_rgba(28,25,23,0.08)] ${
        isSimpleInCart
          ? "lg:border-amber-200/80 lg:ring-2 lg:ring-red-900/12"
          : ""
      }`}
    >
      {item.imageUrl ? (
        <div className="flex shrink-0 items-center self-center">
          <DishPhoto item={item} />
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col justify-between gap-2 lg:min-h-0 lg:h-full">
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-2">
            {item.item_number ? (
              <span className="text-xs font-semibold uppercase tracking-wider text-amber-900 lg:text-sm">
                {item.item_number}
              </span>
            ) : null}
            <h3 className="font-serif text-xl text-stone-950 lg:text-lg xl:text-xl">
              {item.name}
            </h3>
          </div>
          {item.description ? (
            <p className="mt-1 text-sm leading-relaxed text-stone-600 lg:mt-1 lg:text-[15px] lg:leading-snug xl:text-base xl:leading-relaxed">
              {item.description}
            </p>
          ) : null}
        </div>

        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 pr-1">
            <span className="font-semibold text-red-900 lg:text-lg xl:text-xl">
              {formatPriceCentsDe(item.price_cents)}
            </span>
            {item.allergens ? (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-950 lg:px-2.5 lg:py-0.5 lg:text-xs">
                Allergene: {item.allergens}
              </span>
            ) : null}
            {item.additives ? (
              <span className="rounded-full bg-stone-200 px-2 py-0.5 text-xs text-stone-800 lg:px-2.5 lg:py-0.5 lg:text-xs">
                Zusatzstoffe: {item.additives}
              </span>
            ) : null}
          </div>
          {controls}
        </div>
      </div>
    </li>
  );
}