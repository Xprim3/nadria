"use client";

import Image from "@/components/AppImage";
import type { CatalogMenuItem } from "@/lib/ordering/catalog";
import { formatPriceCentsDe } from "@/lib/format";

const ORDERING_TOUCH = "touch-manipulation";

/** Compact controls aligned with description row; add button is a 36px circle for touch. */
const CART_CTRL_H = "h-7 min-h-7 lg:h-8 lg:min-h-8";
const CART_CTRL_PX = "px-2.5 lg:px-3";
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

function MenuItemQtyStepper({
  qty,
  onAdjust,
}: {
  qty: number;
  onAdjust: (delta: number) => void;
}) {
  return (
    <div
      className={`inline-flex ${CART_CTRL_H} shrink-0 items-stretch overflow-hidden rounded-lg border border-border bg-surface shadow-xs ${ORDERING_TOUCH}`}
      role="group"
      aria-label="Menge"
    >
      <button
        type="button"
        onClick={() => onAdjust(-1)}
        className="flex w-7 shrink-0 items-center justify-center border-r border-border bg-surface text-sm font-semibold leading-none text-ink transition-colors hover:bg-surface-muted active:bg-surface-muted lg:w-8"
        aria-label="Menge verringern"
      >
        −
      </button>
      <span className="flex min-w-6 items-center justify-center px-0.5 text-xs font-semibold tabular-nums text-ink lg:min-w-7 lg:px-1 lg:text-sm">
        {qty}
      </span>
      <button
        type="button"
        onClick={() => onAdjust(1)}
        className="flex w-7 shrink-0 items-center justify-center bg-brand-wine text-sm font-semibold leading-none text-brand-gold-soft transition-colors hover:bg-brand-wine-hover active:bg-brand-wine-deep lg:w-8"
        aria-label="Menge erhöhen"
      >
        +
      </button>
    </div>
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
          className={`relative inline-flex ${CART_CTRL_H} ${CART_CTRL_PX} items-center justify-center rounded-lg text-xs font-semibold transition-colors lg:text-sm ${ORDERING_TOUCH} ${
            inCartQty > 0
              ? "bg-brand-gold text-ink ring-2 ring-brand-wine/25"
              : "bg-brand-wine text-brand-gold-soft hover:bg-brand-wine-hover"
          }`}
        >
          Anpassen
          {inCartQty > 0 ? (
            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-gold px-1 text-xs font-bold text-ink ring-2 ring-background">
              {inCartQty}
            </span>
          ) : null}
        </button>
      ) : isSimpleInCart ? (
        <MenuItemQtyStepper qty={inCartQty} onAdjust={onAdjustSimpleQty} />
      ) : (
        <button
          type="button"
          onClick={onAddSimple}
          className={`${ADD_BTN} ${ORDERING_TOUCH}`}
          aria-label={`${item.name} hinzufügen`}
        >
          +
        </button>
      )}
    </div>
  );

  return (
    <li
      className={`flex gap-3 py-4 sm:gap-4 lg:h-full lg:gap-4 lg:rounded-2xl lg:border lg:border-border lg:bg-surface lg:p-4 lg:py-4 lg:shadow-menu-card lg:transition-[box-shadow,border-color,transform] lg:duration-200 motion-reduce:lg:transition-none lg:hover:border-brand-gold-border/90 lg:hover:shadow-menu-card-hover ${
        isSimpleInCart
          ? "lg:border-brand-gold-border/80 lg:ring-2 lg:ring-brand-wine/12"
          : ""
      }`}
    >
      {item.imageUrl ? (
        <div className="flex shrink-0 items-center self-center">
          <DishPhoto item={item} />
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col gap-1 lg:min-h-0 lg:h-full">
        <div className="flex w-full min-w-0 items-start justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-baseline gap-1.5">
            {item.item_number ? (
              <span className="shrink-0 text-xs font-semibold uppercase tracking-wider text-brand-gold-ink lg:text-sm">
                {item.item_number}
              </span>
            ) : null}
            <h3 className="min-w-0 font-sans text-base font-semibold leading-snug text-foreground">
              {item.name}
            </h3>
          </div>
          <span className="shrink-0 pt-0.5 font-semibold tabular-nums leading-none text-foreground">
            {formatPriceCentsDe(item.price_cents)}
          </span>
        </div>

        <div className="flex min-h-9 items-start justify-between gap-3 lg:min-h-8">
          {item.description ? (
            <p className="min-w-0 flex-1 text-sm leading-relaxed text-ink-muted lg:leading-snug xl:text-base xl:leading-relaxed">
              {item.description}
            </p>
          ) : (
            <span className="min-w-0 flex-1" aria-hidden />
          )}
          {controls}
        </div>
      </div>
    </li>
  );
}