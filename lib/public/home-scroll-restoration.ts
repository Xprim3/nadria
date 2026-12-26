/**
 * Inline script run on the homepage before paint so reload does not restore a
 * previous scroll position or keep a fragment in the URL.
 */
export function homeScrollRestorationScript(): string {
  return `(function(){try{history.scrollRestoration="manual";var e=performance.getEntriesByType("navigation")[0];if(!e||e.type!=="reload")return;function r(){if(location.hash){history.replaceState(null,"",location.pathname+location.search)}window.scrollTo(0,0)}r();window.addEventListener("pageshow",function(n){if(n.persisted)return;r()},{once:true})}catch(t){}})();`;
}

/** Whether a navigation entry means the visitor reloaded the page. */
export function isHomeReloadNavigation(
  navigationType: string | undefined,
): boolean {
  return navigationType === "reload";
}