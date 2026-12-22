"use client";

import { memo } from "react";
import Image from "@/components/AppImage";
import type { CatalogMenuItem } from "@/lib/ordering/catalog";
import { formatPriceCentsDe } from "@/lib/format";

const ORDERING_TOUCH = "touch-manipulation";

const ADD_BTN =
  "inline-flex h-9 w-9 min-h-9 min-w-9 shrink-0 items-center justify-center rounded-full border border-brand-wine bg-surface text-lg font-semibold leading-none text-brand-wine transition-colors hover:bg-brand-wine hover:text-brand-gold-soft active:bg-brand-wine-deep active:text-brand-gold-soft";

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

function MenuItemAddButton({
  itemName,
  inCartQty,
  onClick,
}: {
  itemName: string;
  inCartQty: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative ${ADD_BTN} ${ORDERING_TOUCH}`}
      aria-label={`${itemName} hinzufügen`}
    >
      +
      {inCartQty > 0 ? (
        <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-wine px-1 text-xs font-bold tabular-nums text-brand-gold-soft ring-2 ring-background">
          {inCartQty}
        </span>
      ) : null}
    </button>
  );
}

export const OrderingMenuItem = memo(function OrderingMenuItem({
  item,
  inCartQty,
  onAddSimple,
  onOpenCustomize,
}: {
  item: CatalogMenuItem;
  inCartQty: number;
  onAddSimple: (itemId: string) => void;
  onOpenCustomize: (itemId: string) => void;
}) {
  const hasModifiers = item.modifierGroups.length > 0;

  return (
    <li
      className={`ordering-menu-item-row flex gap-3 py-5 sm:gap-4 lg:h-full lg:gap-4 lg:rounded-2xl lg:border lg:border-border lg:bg-surface lg:p-4 lg:py-4 lg:shadow-menu-card lg:transition-[box-shadow,border-color,transform] lg:duration-200 motion-reduce:lg:transition-none lg:hover:border-brand-gold-border/90 lg:hover:shadow-menu-card-hover ${
        inCartQty > 0
          ? "lg:border-brand-gold-border/80 lg:ring-2 lg:ring-brand-wine/12"
          : ""
      }`}
    >
      {item.imageUrl ? (
        <div className="flex shrink-0 items-center self-center">
          <DishPhoto item={item} />
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4">
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex min-w-0 items-baseline gap-1.5">
            {item.item_number ? (
              <span className="shrink-0 text-xs font-semibold uppercase tracking-wider text-brand-gold-ink lg:text-sm">
                {item.item_number}
              </span>
            ) : null}
            <h3 className="min-w-0 font-sans text-base font-semibold leading-snug text-ink">
              {item.name}
            </h3>
          </div>

          {item.description ? (
            <p className="mt-1 text-sm leading-relaxed text-ink-muted lg:leading-snug xl:text-base xl:leading-relaxed">
              {item.description}
            </p>
          ) : null}

          <p className="mt-2 font-semibold tabular-nums text-ink">
            {formatPriceCentsDe(item.price_cents)}
          </p>
        </div>

        <MenuItemAddButton
          itemName={item.name}
          inCartQty={inCartQty}
          onClick={() =>
            hasModifiers ? onOpenCustomize(item.id) : onAddSimple(item.id)
          }
        />
      </div>
    </li>
  );
});