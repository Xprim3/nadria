/**
 * Inline script run on the homepage before paint so open/reload land on the
 * hero instead of restoring a mid-page scroll (e.g. the dish gallery).
 *
 * Intentional hashes like `#teller` / `#gallery` are left alone so deep links
 * and in-page nav still work. `#top` / empty hash still reset to the hero.
 */
export function homeScrollRestorationScript(): string {
  return `(function(){try{history.scrollRestoration="manual";var e=performance.getEntriesByType("navigation")[0];var t=e&&e.type;function h(){var a=location.hash;return!!(a&&a!=="#"&&a!=="#top")}function r(){if(h())return;window.scrollTo(0,0)}if(t==="back_forward")return;r();window.addEventListener("pageshow",function(n){if(n.persisted)return;if(t==="back_forward")return;r()},{once:true})}catch(c){}})();`;
}

/** Whether a navigation entry means the visitor reloaded the page. */
export function isHomeReloadNavigation(
  navigationType: string | undefined,
): boolean {
  return navigationType === "reload";
}

/** Section hashes that should keep their scroll target on open/reload. */
export function isIntentionalHomeSectionHash(hash: string): boolean {
  if (!hash || hash === "#" || hash === "#top") return false;
  return true;
}
