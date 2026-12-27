"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import {
  luxuryNav,
  luxuryNavLinkClass,
  luxuryWrapClass,
} from "@/components/public/luxury/styles";
import { HeroGoldLineLogo } from "@/components/public/HeroGoldLineLogo";
import { cn } from "@/lib/cn";

const drawerEase = "cubic-bezier(0.32, 0.72, 0, 1)";

/** Match Qissa-style reveal: hero bleeds under the bar until the guest scrolls. */
const HEADER_SOLID_SCROLL_Y = 36;

function subscribeHeaderScroll(onStoreChange: () => void) {
  const onScroll = () => {
    onStoreChange();
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  return () => window.removeEventListener("scroll", onScroll);
}

function getHeaderScrollSnapshot() {
  return window.scrollY > HEADER_SOLID_SCROLL_Y;
}

function getHeaderScrollServerSnapshot() {
  return false;
}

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
}: {
  open: boolean;
  onClose: () => void;
  panelId: string;
}) {
  const nav = luxuryNav;
  const drawerLinkClass =
    "luxury-hero-focus block touch-manipulation py-4 pr-[max(1.25rem,env(safe-area-inset-right,1.25rem))] pl-5 font-luxury-sans text-xl font-medium uppercase tracking-[0.14em] text-luxury-cream transition active:bg-luxury-cream/10 hover:bg-luxury-cream/5 focus-visible:bg-luxury-cream/5 sm:py-5 sm:pr-5 sm:text-2xl";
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
            <HeroGoldLineLogo className="h-[2.65rem] w-[2.65rem] sm:h-[3rem] sm:w-[3rem]" />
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
                <a href={item.href} className={drawerLinkClass} onClick={onClose}>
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
  orderingEnabled: _orderingEnabled = true,
}: {
  restaurantName: string;
  orderingEnabled?: boolean;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const panelId = useId();
  const headerRef = useRef<HTMLElement | null>(null);
  const scrolled = useSyncExternalStore(
    subscribeHeaderScroll,
    getHeaderScrollSnapshot,
    getHeaderScrollServerSnapshot,
  );

  const closeMenu = () => setMenuOpen(false);
  const headerSolid = scrolled || menuOpen;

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

  const headerShell = cn(
    "fixed top-0 right-0 left-0 z-50 pt-[env(safe-area-inset-top,0px)] text-luxury-cream",
    "transition-[background-color,border-color,box-shadow] duration-300 ease-out motion-reduce:transition-none",
    headerSolid
      ? "border-b border-luxury-gold/30 bg-luxury-dark/95 shadow-[0_8px_32px_rgba(8,5,3,0.35)] backdrop-blur-sm"
      : "border-b border-transparent bg-transparent shadow-none backdrop-blur-none",
  );

  const menuButtonClass = cn(
    "inline-flex h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 touch-manipulation items-center justify-center border transition active:scale-[0.98]",
    "luxury-hero-focus",
    "border-luxury-cream/65 bg-transparent text-luxury-cream hover:bg-luxury-cream/10",
  );

  return (
    <>
      <header
        ref={headerRef}
        data-header-solid={headerSolid ? "true" : "false"}
        className={cn(headerShell, "overflow-x-clip")}
      >
        <div className={cn(luxuryWrapClass, "min-w-0")}>
          <div className="flex min-h-[4.25rem] min-w-0 items-center justify-between gap-3 min-[360px]:min-h-[4.5rem] sm:min-h-[5rem] lg:min-h-[6.5rem]">
            <a
              href="#top"
              className="site-header-logo-link luxury-hero-focus flex shrink-0 touch-manipulation items-center py-1"
              aria-label={restaurantName}
            >
              <HeroGoldLineLogo
                strongStroke
                className="site-header-logo-mark h-[4rem] w-[4rem] min-[360px]:h-[4.25rem] min-[360px]:w-[4.25rem] sm:h-[4.5rem] sm:w-[4.5rem] lg:h-[5.75rem] lg:w-[5.75rem]"
              />
            </a>

            <nav
              className="hidden min-w-0 items-center justify-end gap-6 lg:flex xl:gap-8"
              aria-label="Hauptnavigation"
            >
              {luxuryNav.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className={cn(luxuryNavLinkClass(true), "inline-flex shrink-0")}
                >
                  {item.label}
                </a>
              ))}
            </nav>

            <button
              type="button"
              className={cn(menuButtonClass, "lg:hidden")}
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
      </header>

      <MobileMenuDrawer open={menuOpen} onClose={closeMenu} panelId={panelId} />
    </>
  );
}