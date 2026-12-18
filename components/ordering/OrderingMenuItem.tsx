"use client";

import Image from "@/components/AppImage";
import {
  ORDERING_QTY_MINUS_BTN,
  ORDERING_QTY_PLUS_BTN,
} from "@/components/ordering/ordering-quantity-buttons";
import type { CatalogMenuItem } from "@/lib/ordering/catalog";
import { formatPriceCentsDe } from "@/lib/format";

const ORDERING_TOUCH = "touch-manipulation";

const QTY_BTN_DESKTOP =
  "lg:h-11 lg:w-11 lg:text-xl max-lg:h-9 max-lg:w-9 max-lg:text-lg";

const DISH_IMAGE_CLASS =
  "rounded-xl object-cover shrink-0 w-20 h-20 sm:w-24 sm:h-24 lg:w-28 lg:h-28 xl:w-32 xl:h-32";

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
    <div className="mt-0 flex shrink-0 items-center justify-end max-lg:self-center lg:mt-auto lg:pt-4">
      {hasModifiers ? (
        <button
          type="button"
          onClick={onOpenCustomize}
          className={`relative inline-flex h-10 min-w-10 items-center justify-center rounded-full px-4 text-sm font-semibold transition-colors lg:h-11 lg:min-w-[7.5rem] lg:px-5 lg:text-base ${ORDERING_TOUCH} ${
            inCartQty > 0
              ? "bg-amber-200 text-stone-950 ring-2 ring-red-900/25"
              : "bg-red-900 text-amber-50 hover:bg-[#6e1919]"
          }`}
        >
          Anpassen
          {inCartQty > 0 ? (
            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-200 px-1 text-xs font-bold text-stone-950 ring-2 ring-[#faf7f2] lg:h-6 lg:min-w-6 lg:text-sm">
              {inCartQty}
            </span>
          ) : null}
        </button>
      ) : isSimpleInCart ? (
        <div className="flex items-center gap-1.5 lg:gap-2">
          <button
            type="button"
            onClick={() => onAdjustSimpleQty(-1)}
            className={`${ORDERING_QTY_MINUS_BTN} ${QTY_BTN_DESKTOP}`}
            aria-label="Menge verringern"
          >
            −
          </button>
          <span className="w-8 text-center text-base font-semibold tabular-nums lg:w-10 lg:text-lg">
            {inCartQty}
          </span>
          <button
            type="button"
            onClick={() => onAdjustSimpleQty(1)}
            className={`${ORDERING_QTY_PLUS_BTN} ${QTY_BTN_DESKTOP}`}
            aria-label="Menge erhöhen"
          >
            +
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={onAddSimple}
          className={`inline-flex h-10 w-10 items-center justify-center rounded-full bg-red-900 text-lg font-semibold text-amber-50 transition-colors hover:bg-[#6e1919] lg:h-11 lg:w-11 lg:text-xl ${ORDERING_TOUCH}`}
          aria-label={`${item.name} hinzufügen`}
        >
          +
        </button>
      )}
    </div>
  );

  const textBlock = (
    <div className="min-w-0 flex-1">
      <div className="flex flex-wrap items-baseline gap-2">
        {item.item_number ? (
          <span className="text-xs font-semibold uppercase tracking-wider text-amber-900 lg:text-sm">
            {item.item_number}
          </span>
        ) : null}
        <h3 className="font-serif text-xl text-stone-950 lg:text-xl xl:text-[1.35rem]">
          {item.name}
        </h3>
      </div>
      {item.description ? (
        <p className="mt-1 text-sm leading-relaxed text-stone-600 lg:mt-1.5 lg:text-[15px] lg:leading-relaxed xl:text-base">
          {item.description}
        </p>
      ) : null}
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 lg:mt-3">
        <span className="font-semibold text-red-900 lg:text-xl lg:font-semibold">
          {formatPriceCentsDe(item.price_cents)}
        </span>
        {item.allergens ? (
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-950 lg:px-2.5 lg:py-1 lg:text-sm">
            Allergene: {item.allergens}
          </span>
        ) : null}
        {item.additives ? (
          <span className="rounded-full bg-stone-200 px-2 py-0.5 text-xs text-stone-800 lg:px-2.5 lg:py-1 lg:text-sm">
            Zusatzstoffe: {item.additives}
          </span>
        ) : null}
      </div>
    </div>
  );

  return (
    <li
      className={`max-lg:flex max-lg:items-center max-lg:gap-3 max-lg:py-4 sm:max-lg:gap-4 lg:flex lg:h-full lg:flex-col lg:rounded-2xl lg:border lg:border-stone-200/90 lg:bg-white lg:p-5 lg:shadow-[0_1px_3px_rgba(28,25,23,0.05)] lg:transition-[box-shadow,border-color,transform] lg:duration-200 motion-reduce:lg:transition-none lg:hover:border-amber-200/90 lg:hover:shadow-[0_6px_22px_rgba(28,25,23,0.08)] ${
        isSimpleInCart
          ? "lg:border-amber-200/80 lg:ring-2 lg:ring-red-900/12"
          : ""
      }`}
    >
      <div className="flex min-w-0 flex-1 items-start gap-3 max-lg:w-full sm:max-lg:gap-4 lg:w-full lg:flex-1 lg:flex-row lg:gap-4">
        {item.imageUrl ? (
          <div className="max-lg:order-first shrink-0 lg:hidden">
            <DishPhoto item={item} />
          </div>
        ) : null}
        {textBlock}
        {item.imageUrl ? (
          <div className="hidden shrink-0 lg:block">
            <DishPhoto item={item} />
          </div>
        ) : null}
      </div>

      {controls}
    </li>
  );
}