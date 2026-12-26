"use client";

import Link from "next/link";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import { ActiveOrderHeaderButton } from "@/components/ordering/ActiveOrderHeaderButton";
import {
  luxuryBrandLeadClass,
  luxuryBrandSubClass,
  luxuryBtnGoldClass,
  luxuryNav,
  luxuryNavLinkClass,
  luxuryWrapClass,
} from "@/components/public/luxury/styles";
import { getHeaderBrand } from "@/lib/brand-name";
import { cn } from "@/lib/cn";

const PHONE_DISPLAY = "0651 966 45 88";
const PHONE_HREF = "tel:+496519664588";

const drawerEase = "cubic-bezier(0.32, 0.72, 0, 1)";

function IconMenu(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden {...props}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
    </svg>
  );
}

function IconClose(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden {...props}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
    </svg>
  );
}

function MobileMenuDrawer({
  open,
  onClose,
  panelId,
  brandLead,
  brandSub,
}: {
  open: boolean;
  onClose: () => void;
  panelId: string;
  brandLead: string;
  brandSub: string;
}) {
  const nav = luxuryNav;
  const canUseDom = useSyncExternalStore(
    () => () => {
      // no-op: document availability does not change after mount
    },
    () => true,
    () => false,
  );

  if (!canUseDom) {
    return null;
  }

  return createPortal(
    <div
      className="md:hidden"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 200_000,
        pointerEvents: open ? "auto" : "none",
      }}
      aria-hidden={!open}
    >
      <button
        type="button"
        tabIndex={-1}
        className="absolute inset-0 z-0 block border-0 bg-luxury-dark/55 p-0 transition-opacity duration-300 motion-reduce:transition-none"
        style={{
          opacity: open ? 1 : 0,
          pointerEvents: open ? "auto" : "none",
        }}
        aria-label="Menü schließen"
        onClick={onClose}
      />
      <aside
        id={panelId}
        role="dialog"
        aria-modal="true"
        aria-hidden={!open}
        aria-label="Restaurant-Navigation"
        className="absolute top-0 right-0 z-10 flex h-dvh w-[min(22rem,88vw)] max-w-full flex-col overflow-hidden border-l border-luxury-gold/30 bg-luxury-dark text-luxury-cream shadow-[-8px_0_32px_rgba(12,8,5,0.45)] will-change-transform motion-reduce:transform-none"
        style={{
          paddingTop: "env(safe-area-inset-top, 0px)",
          paddingBottom: "max(1rem, env(safe-area-inset-bottom, 0px))",
          transform: open ? "translate3d(0,0,0)" : "translate3d(100%,0,0)",
          transition: `transform 320ms ${drawerEase}`,
        }}
      >
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-luxury-gold/25 px-5 py-3 pr-[max(1.25rem,env(safe-area-inset-right,1.25rem))] pl-[max(1.25rem,env(safe-area-inset-left,1.25rem))] sm:gap-3">
          <div className="min-w-0 flex-1 pr-1">
            <p className={cn(luxuryBrandLeadClass(true), "text-[1.875rem] sm:text-[2.25rem]")}>
              {brandLead}
            </p>
            <p className={cn(luxuryBrandSubClass(true), "mt-1.5")}>{brandSub}</p>
          </div>
          <button
            type="button"
            className="luxury-hero-focus inline-flex h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 touch-manipulation items-center justify-center self-center border border-luxury-cream/50 bg-luxury-dark text-luxury-cream transition active:bg-luxury-cream/10 hover:bg-luxury-cream/10"
            aria-label="Menü schließen"
            onClick={onClose}
          >
            <IconClose className="block h-6 w-6" />
          </button>
        </div>

        <nav
          className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain"
          aria-label="Hauptnavigation"
        >
          <ul className="divide-y divide-luxury-gold/20">
            {nav.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  className="luxury-hero-focus block touch-manipulation py-4 pr-[max(1.25rem,env(safe-area-inset-right,1.25rem))] pl-5 font-luxury-sans text-xl font-medium uppercase tracking-[0.14em] text-luxury-cream transition active:bg-luxury-cream/10 hover:bg-luxury-cream/5 focus-visible:bg-luxury-cream/5 sm:py-5 sm:pr-5 sm:text-2xl"
                  onClick={onClose}
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </aside>
    </div>,
    document.body,
  );
}

export function SiteHeader({
  restaurantName,
  orderingEnabled = true,
}: {
  restaurantName: string;
  orderingEnabled?: boolean;
}) {
  const { lead: brandLead, sub: brandSub } = getHeaderBrand();
  const [menuOpen, setMenuOpen] = useState(false);
  const [solidBar, setSolidBar] = useState(false);
  const panelId = useId();
  const headerRef = useRef<HTMLElement | null>(null);
  const solidBarRef = useRef(false);

  const closeMenu = () => setMenuOpen(false);

  useEffect(() => {
    const applySolidFromScroll = () => {
      const headerH = headerRef.current?.getBoundingClientRect().height ?? 88;
      const hero = document.getElementById("hero");
      const next =
        hero === null
          ? true
          : hero.getBoundingClientRect().bottom <= headerH + 2;
      if (next !== solidBarRef.current) {
        solidBarRef.current = next;
        setSolidBar(next);
      }
    };

    let rafId: number | null = null;
    const onScroll = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        applySolidFromScroll();
      });
    };

    applySolidFromScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, []);

  useLayoutEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const setVar = () => {
      document.documentElement.style.setProperty(
        "--site-header-h",
        `${el.getBoundingClientRect().height}px`,
      );
    };
    setVar();
    const ro = new ResizeObserver(setVar);
    ro.observe(el);
    window.addEventListener("resize", setVar);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", setVar);
      document.documentElement.style.removeProperty("--site-header-h");
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeMenu();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [menuOpen]);

  const overHero = !solidBar;
  const orderTone = overHero ? "site-hero" : "site-light";

  const headerShell = cn(
    "fixed top-0 right-0 left-0 z-50 pt-[env(safe-area-inset-top,0px)] text-luxury-cream transition-[background-color,border-color] duration-300 ease-out motion-reduce:transition-none",
    overHero
      ? "border-b border-luxury-cream/24 bg-luxury-dark lg:bg-transparent"
      : "border-b border-luxury-gold/30 bg-luxury-dark/95 backdrop-blur-sm",
  );

  const menuButtonClass = cn(
    "inline-flex h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 touch-manipulation items-center justify-center border transition active:scale-[0.98] lg:hidden",
    "luxury-hero-focus",
    overHero
      ? "border-luxury-cream/65 bg-transparent text-luxury-cream hover:bg-luxury-cream/10"
      : "border-luxury-cream/65 bg-transparent text-luxury-cream hover:bg-luxury-cream/10",
  );

  const orderHref = orderingEnabled ? "/bestellen" : "https://skanom.com/adriatrier";

  return (
    <>
      <header ref={headerRef} className={headerShell}>
        <div className={luxuryWrapClass}>
          <div className="flex min-h-[4.75rem] items-center justify-between gap-3 sm:min-h-[5.5rem] lg:min-h-[6.5rem]">
            <a
              href="#top"
              className="luxury-hero-focus flex min-w-0 shrink-0 flex-col touch-manipulation"
              aria-label={restaurantName}
            >
              <span className={luxuryBrandLeadClass(!overHero)}>{brandLead}</span>
              <span className={luxuryBrandSubClass(!overHero)}>{brandSub}</span>
            </a>

            <nav
              className="hidden items-center gap-8 lg:flex"
              aria-label="Hauptnavigation"
            >
              {luxuryNav.map((item) => (
                <a key={item.href} href={item.href} className={luxuryNavLinkClass(!overHero)}>
                  {item.label}
                </a>
              ))}
            </nav>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <a
                href={PHONE_HREF}
                className={cn(
                  luxuryNavLinkClass(!overHero),
                  "hidden normal-case tracking-[0.04em] xl:inline-flex",
                )}
              >
                {PHONE_DISPLAY}
              </a>
              <div className="hidden items-center gap-2 lg:flex">
                <ActiveOrderHeaderButton tone={orderTone} className="shrink-0" />
              </div>
              <Link
                href={orderHref}
                {...(orderingEnabled
                  ? {}
                  : { target: "_blank", rel: "external noopener noreferrer" })}
                className={cn(
                  luxuryBtnGoldClass,
                  "min-h-11 px-3 text-xs sm:min-h-[2.875rem] sm:px-4 sm:text-[0.8125rem]",
                )}
              >
                Online bestellen
              </Link>
              <div className="flex min-w-0 items-center gap-1.5 lg:hidden">
                <ActiveOrderHeaderButton tone={orderTone} compact className="min-w-0" />
                <button
                  type="button"
                  className={menuButtonClass}
                  aria-expanded={menuOpen}
                  aria-controls={panelId}
                  aria-label={menuOpen ? "Menü schließen" : "Menü öffnen"}
                  onClick={() => setMenuOpen((o) => !o)}
                >
                  {menuOpen ? (
                    <IconClose className="h-6 w-6" />
                  ) : (
                    <IconMenu className="h-6 w-6" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      <MobileMenuDrawer
        open={menuOpen}
        onClose={closeMenu}
        panelId={panelId}
        brandLead={brandLead}
        brandSub={brandSub}
      />
    </>
  );
}