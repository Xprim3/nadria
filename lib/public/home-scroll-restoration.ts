/**
 * Inline script run on the homepage before paint so open/reload land on the
 * hero instead of restoring a mid-page scroll (e.g. the dish gallery).
 *
 * Intentional hashes like `#teller` / `#gallery` are left alone so deep links
 * and in-page nav still work. `#top` / empty hash still reset to the hero.
 */
export function homeScrollRestorationScript(): string {
  return `(function(){try{
var e=performance.getEntriesByType("navigation")[0];
var t=e&&e.type;
if(t==="back_forward"){history.scrollRestoration="auto";return}
history.scrollRestoration="manual";
var interacted=false;
["wheel","touchstart","pointerdown","keydown"].forEach(function(n){window.addEventListener(n,function(){interacted=true},{once:true,passive:true})});
function h(){var a=location.hash;return!!(a&&a!=="#"&&a!=="#top")}
function r(){if(h()||interacted)return;window.scrollTo({top:0,left:0,behavior:"instant"})}
r();
window.addEventListener("pageshow",function(n){
 if(!n.persisted)r();
 setTimeout(function(){history.scrollRestoration="auto"},0);
},{once:true});
}catch(c){}})();`;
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
